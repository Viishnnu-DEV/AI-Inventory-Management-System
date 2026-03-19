const { GoogleGenerativeAI } = require("@google/generative-ai");
const express = require("express");
const cors = require("cors");
const { MongoClient, ObjectId } = require("mongodb");
const Replicate = require("replicate");
require("dotenv").config();

const app = express();
const PORT = 5000;

/* ======================
   MIDDLEWARE
====================== */
app.use(cors());
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

/* ======================
   MONGODB CONNECTION
====================== */
const uri = "mongodb+srv://EventEasy:vishnu2146@cluster0.ycoma0f.mongodb.net/?retryWrites=true&w=majority";
const client = new MongoClient(uri);

let usersCollection;
let ordersCollection;
let designsCollection;
let productsCollection;
let otpCollection;

// In-memory cache for admin chat context (avoids re-fetching all data every message)
const ADMIN_CHAT_CACHE_TTL_MS = 90 * 1000; // 90 seconds
let adminChatContextCache = { text: null, ts: 0 };

async function buildAdminChatContext() {
  const now = Date.now();
  if (adminChatContextCache.text && (now - adminChatContextCache.ts) < ADMIN_CHAT_CACHE_TTL_MS) {
    return adminChatContextCache.text;
  }

  const [recentOrders, products, usersCount, statsAgg, ordersForTop] = await Promise.all([
    ordersCollection.find({}).sort({ createdAt: -1 }).limit(20)
      .project({ _id: 1, customerName: 1, status: 1, totalPrice: 1, price: 1, createdAt: 1, items: 1 })
      .toArray(),
    productsCollection.find({}).project({ name: 1, stock: 1 }).toArray(),
    usersCollection.countDocuments(),
    ordersCollection.aggregate([
      { $group: { _id: null, totalRevenue: { $sum: { $ifNull: ["$totalPrice", "$price"] } }, count: { $sum: 1 }, byStatus: { $push: "$status" } } },
      { $project: { totalRevenue: 1, count: 1, byStatus: 1 } }
    ]).toArray(),
    ordersCollection.find({}).sort({ createdAt: -1 }).limit(200).project({ items: 1, productName: 1 }).toArray()
  ]);

  const totalRevenue = (statsAgg[0] && statsAgg[0].totalRevenue) || 0;
  const totalOrders = (statsAgg[0] && statsAgg[0].count) || 0;
  const statusCounts = { Pending: 0, Shipped: 0, Delivered: 0, Cancelled: 0 };
  if (statsAgg[0] && statsAgg[0].byStatus) {
    statsAgg[0].byStatus.forEach(s => { const k = s || "Pending"; statusCounts[k] = (statusCounts[k] || 0) + 1; });
  }
  const statusSummary = Object.entries(statusCounts).map(([k, v]) => `${k}: ${v}`).join(", ");

  const today = new Date().setHours(0, 0, 0, 0);
  const todayRevenue = recentOrders
    .filter(o => new Date(o.createdAt).setHours(0, 0, 0, 0) === today)
    .reduce((acc, o) => acc + (o.totalPrice || o.price || 0), 0);

  const recentOrdersSummary = recentOrders.map(o => ({
    orderId: `#${o._id.toString().slice(-6)}`,
    date: new Date(o.createdAt).toLocaleDateString(),
    customer: o.customerName,
    status: o.status || "Pending",
    total: `₹${o.totalPrice || o.price}`,
    items: Array.isArray(o.items) ? o.items.length : 1
  }));

  const productCounts = {};
  (ordersForTop || []).forEach(order => {
    if (order.items && order.items.length) {
      order.items.forEach(item => { productCounts[item.name] = (productCounts[item.name] || 0) + (item.quantity || 1); });
    } else if (order.productName) productCounts[order.productName] = (productCounts[order.productName] || 0) + 1;
  });
  const topProducts = Object.entries(productCounts).sort((a, b) => b[1] - a[1]).slice(0, 3)
    .map(([name, count]) => `${name} (${count} sold)`).join(", ");

  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const salesHistory = await ordersCollection.find({ createdAt: { $gte: thirtyDaysAgo } })
    .project({ createdAt: 1, totalPrice: 1, price: 1 }).toArray();
  const salesHistoryFormatted = salesHistory.map(o => ({
    date: new Date(o.createdAt).toISOString().split("T")[0],
    amount: o.totalPrice || o.price || 0
  }));

  const lowStockThreshold = 10;
  const inventoryAlerts = products
    .map(p => {
      const total = Object.values(p.stock || {}).reduce((a, b) => a + (parseInt(b) || 0), 0);
      return total < lowStockThreshold ? `${p.name} (Only ${total} left)` : null;
    })
    .filter(Boolean).join(", ");

  const estimatedProfit = totalRevenue * 0.30;
  const contextText = `
--- 📊 LIVE STORE DATA ---
FINANCIALS:
- Total Lifetime Revenue: ₹${totalRevenue.toLocaleString()}
- Estimated Net Profit: ₹${estimatedProfit.toLocaleString()} (~30% margin)
- Today's Revenue: ₹${todayRevenue.toLocaleString()}

RECENT ORDERS (Last 20 of ${totalOrders} total):
${JSON.stringify(recentOrdersSummary, null, 2)}

ORDER SUMMARY:
- Total Orders: ${totalOrders}
- Status Breakdown: ${statusSummary}

INVENTORY & USERS:
- Total Products: ${products.length}
- Best Selling Products: ${topProducts || "No sales yet"}
- Low Stock Alerts: ${inventoryAlerts || "All stock levels healthy"}
- Total Registered Customers: ${usersCount}

SALES HISTORY (Last 30 Days):
${JSON.stringify(salesHistoryFormatted)}
`;
  adminChatContextCache = { text: contextText, ts: now };
  return contextText;
}

async function connectDB() {
  try {
    await client.connect();
    const db = client.db("CustomStudio");

    usersCollection = db.collection("users");
    ordersCollection = db.collection("orders");
    designsCollection = db.collection("designs");
    productsCollection = db.collection("products");
    otpCollection = db.collection("otps");

    console.log("MongoDB connected");
  } catch (err) {
    console.error("DB connection error:", err);
  }
}
connectDB();

/* ======================
   ROUTES
====================== */

// Test route
app.get("/", (req, res) => {
  res.send("Backend is running");
});

// Import Email Service
const { sendOrderConfirmation, sendOtpEmail } = require("./utils/emailService");

// 1. SIGNUP (Step 1: Send OTP)
app.post("/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: "Missing fields" });
    }

    // Check if user already exists
    const existingUser = await usersCollection.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: "Email already exists" });
    }

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // Store OTP (upsert to replace old OTP for same email)
    await otpCollection.updateOne(
      { email },
      { $set: { email, otp, name, password, createdAt: new Date() } },
      { upsert: true }
    );

    // Send Email
    sendOtpEmail(email, otp);

    res.json({ success: true, message: "OTP sent to email" });
  } catch (err) {
    console.error("Signup error:", err);
    res.status(500).json({ success: false });
  }
});

// 2. VERIFY OTP (Step 2: Create Account)
app.post("/verify-otp", async (req, res) => {
  try {
    const { email, otp } = req.body;

    const record = await otpCollection.findOne({ email });

    if (!record) {
      return res.status(400).json({ success: false, message: "OTP not found/expired" });
    }

    if (record.otp !== otp) {
      return res.status(400).json({ success: false, message: "Invalid OTP" });
    }

    // OTP is valid -> Create User
    await usersCollection.insertOne({
      name: record.name,
      email: record.email,
      password: record.password,
    });

    // Delete OTP after success
    await otpCollection.deleteOne({ email });

    res.json({ success: true, message: "Account created successfully" });
  } catch (err) {
    console.error("Verify OTP error:", err);
    res.status(500).json({ success: false });
  }
});

// SIGN IN
app.post("/signin", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await usersCollection.findOne({ email, password });
    res.json({ success: !!user });
  } catch (err) {
    console.error("Signin error:", err);
    res.status(500).json({ success: false });
  }
});
// ADMIN LOGIN (Role-Based)
app.post("/admin/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await usersCollection.findOne({ email, password });

    if (user && user.role === "admin") {
      res.json({ success: true, admin: { name: user.name, email: user.email } });
    } else {
      res.status(401).json({ success: false, message: "Invalid credentials or not an admin" });
    }
  } catch (err) {
    console.error("Admin login error:", err);
    res.status(500).json({ success: false });
  }
});

// GET USER DETAILS
app.get("/user/:email", async (req, res) => {
  try {
    const { email } = req.params;
    const user = await usersCollection.findOne({ email });
    if (user) {
      res.json({ success: true, user });
    } else {
      res.status(404).json({ success: false, message: "User not found" });
    }
  } catch (err) {
    console.error("Fetch user error:", err);
    res.status(500).json({ success: false });
  }
});

// UPDATE USER DETAILS
app.put("/user/:email", async (req, res) => {
  try {
    const { email } = req.params;
    const { name, phone, address } = req.body;
    await usersCollection.updateOne(
      { email },
      { $set: { name, phone, address } }
    );
    res.json({ success: true });
  } catch (err) {
    console.error("Update user error:", err);
    res.status(500).json({ success: false });
  }
});

// ORDER
app.post("/order", async (req, res) => {
  try {
    const orderPromise = await ordersCollection.insertOne(req.body);
    const order = { ...req.body, _id: orderPromise.insertedId };

    // DECREMENT STOCK
    if (order.items && Array.isArray(order.items)) {
      for (const item of order.items) {
        if (item.productId && item.size && item.quantity) {
          // Decrement specific size stock using ID
          await productsCollection.updateOne(
            { _id: new ObjectId(item.productId) },
            { $inc: { [`stock.${item.size}`]: -item.quantity } }
          );
        }
      }
    }

    // Send Email (Non-blocking)
    sendOrderConfirmation(order, req.body.userEmail);

    res.json({ success: true, orderId: orderPromise.insertedId });
  } catch (err) {
    console.error("Order error:", err);
    res.status(500).json({ success: false });
  }
});

// GET ALL ORDERS (Admin) — fast: sort in DB, limit to last 300
const ORDERS_LIMIT = 300;
app.get("/orders", async (req, res) => {
  try {
    const orders = await ordersCollection
      .find({})
      .sort({ createdAt: -1 })
      .limit(ORDERS_LIMIT)
      .toArray();
    res.json({ success: true, orders });
  } catch (err) {
    console.error("Fetch orders error:", err);
    res.status(500).json({ success: false });
  }
});

// UPDATE ORDER STATUS (Admin)
app.put("/order/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    await ordersCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: { status } }
    );

    res.json({ success: true });
  } catch (err) {
    console.error("Update order error:", err);
    res.status(500).json({ success: false });
  }
});

// CANCEL ORDER (User)
app.put("/order/:id/cancel", async (req, res) => {
  try {
    const { id } = req.params;
    const { ObjectId } = require("mongodb");

    const order = await ordersCollection.findOne({ _id: new ObjectId(id) });
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    if (["Shipped", "Out for Delivery", "Delivered", "Cancelled"].includes(order.status)) {
      return res.status(400).json({ success: false, message: "Cannot cancel order at this stage" });
    }

    await ordersCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: { status: "Cancelled" } }
    );

    res.json({ success: true, message: "Order cancelled" });
  } catch (err) {
    console.error("Cancel order error:", err);
    res.status(500).json({ success: false });
  }
});

// GET USER ORDERS
app.get("/orders/:email", async (req, res) => {
  try {
    const { email } = req.params;
    const orders = await ordersCollection.find({ userEmail: email }).toArray();
    res.json({ success: true, orders });
  } catch (err) {
    console.error("Fetch user orders error:", err);
    res.status(500).json({ success: false });
  }
});

// SAVE DESIGN
app.post("/designs", async (req, res) => {
  try {
    await designsCollection.insertOne(req.body);
    res.json({ success: true });
  } catch (err) {
    console.error("Save design error:", err);
    res.status(500).json({ success: false });
  }
});

app.get("/designs/:email", async (req, res) => {
  try {
    const { email } = req.params;
    const designs = await designsCollection.find({ userEmail: email }).toArray();
    res.json({ success: true, designs });
  } catch (err) {
    console.error("Fetch designs error:", err);
    res.status(500).json({ success: false });
  }
});

// WISHLIST TOGGLE (Add/Remove)
app.post("/wishlist/toggle", async (req, res) => {
  try {
    const { email, productId } = req.body;
    if (!email || !productId) return res.status(400).json({ success: false, message: "Missing fields" });

    const user = await usersCollection.findOne({ email });
    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    const wishlist = user.wishlist || [];
    const index = wishlist.indexOf(productId);

    if (index === -1) {
      // Add
      await usersCollection.updateOne({ email }, { $push: { wishlist: productId } });
      res.json({ success: true, action: "added" });
    } else {
      // Remove
      await usersCollection.updateOne({ email }, { $pull: { wishlist: productId } });
      res.json({ success: true, action: "removed" });
    }
  } catch (err) {
    console.error("Wishlist toggle error:", err);
    res.status(500).json({ success: false });
  }
});

// GET WISHLIST ITEMS (Populated)
app.get("/wishlist/:email", async (req, res) => {
  try {
    const { email } = req.params;
    const user = await usersCollection.findOne({ email });
    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    const wishlistIds = user.wishlist || [];
    if (wishlistIds.length === 0) return res.json({ success: true, wishlist: [] });

    const { ObjectId } = require("mongodb");
    const objectIds = wishlistIds.map(id => new ObjectId(id));

    const products = await productsCollection.find({ _id: { $in: objectIds } }).toArray();
    res.json({ success: true, wishlist: products });
  } catch (err) {
    console.error("Get wishlist error:", err);
    res.status(500).json({ success: false });
  }
});

// ADMIN AI CHAT (LLM) — uses cached context for speed
const CHAT_SYSTEM_PROMPT = `You are the AI Business Assistant for "Custom Studio". Answer ONLY from the store data below. Be brief and professional. Refuse off-topic questions. Signature for emails: "The Custom Studio Team".`;

app.post("/admin/chat", async (req, res) => {
  try {
    const { message } = req.body;
    if (!process.env.GEMINI_API_KEY) {
      return res.json({ success: true, response: "⚠️ GEMINI_API_KEY is missing in backend/.env" });
    }

    const contextText = await buildAdminChatContext();
    const prompt = `${CHAT_SYSTEM_PROMPT}\n\n${contextText}\n\n--- USER QUESTION ---\n"${message}"\n\nAnswer briefly:`;

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const result = await model.generateContent(prompt);
    const responseText = result.response.text();

    res.json({ success: true, response: responseText });
  } catch (err) {
    console.error("Admin chat error:", err);
    res.status(500).json({ success: false, response: "Error processing query." });
  }
});

// GET PRODUCTS (All)
app.get("/products", async (req, res) => {
  try {
    const products = await productsCollection.find({}).toArray();
    res.json({ success: true, products });
  } catch (err) {
    console.error("Get products error:", err);
    res.status(500).json({ success: false, message: "Failed to fetch products" });
  }
});

// GET SINGLE PRODUCT (For Live Product Page)
app.get("/products/:id", async (req, res) => {
  try {
    const { ObjectId } = require("mongodb");
    const product = await productsCollection.findOne({ _id: new ObjectId(req.params.id) });
    if (!product) return res.status(404).json({ success: false, message: "Product not found" });

    // NO FALLBACK: If stock is missing, it remains missing (undefined).
    // The frontend will treat undefined as 0 (Out of Stock).
    // if (!product.stock) {
    //   product.stock = { XS: 10, S: 10, M: 10, L: 10, XL: 10 };
    // }

    res.json({ success: true, product });
  } catch (err) {
    console.error("Get product error:", err);
    res.status(500).json({ success: false, message: "Failed to fetch product" });
  }
});

app.post("/products", async (req, res) => {
  try {
    const { name, price, image, category, stock } = req.body;
    if (!name || !price || !image) {
      return res.status(400).json({ success: false, message: "Missing fields" });
    }
    const newProduct = {
      name,
      price: parseFloat(price),
      image,
      category: category || "General",
      // Default stock if not provided: 0 per size
      stock: stock || { XS: 0, S: 0, M: 0, L: 0, XL: 0 },
      createdAt: new Date(),
    };
    await productsCollection.insertOne(newProduct);
    res.json({ success: true, message: "Product added" });
  } catch (err) {
    console.error("Add product error:", err);
    res.status(500).json({ success: false });
  }
});

app.delete("/products/:id", async (req, res) => {
  try {
    const { id } = req.params;
    await productsCollection.deleteOne({ _id: new ObjectId(id) });
    res.json({ success: true, message: "Product deleted" });
  } catch (err) {
    console.error("Delete product error:", err);
    res.status(500).json({ success: false });
  }
});

// UPDATE PRODUCT (Stock/Price)
app.put("/products/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { stock, price } = req.body; // Allow updating stock and price

    const updateFields = {};
    if (stock) updateFields.stock = stock;
    if (price) updateFields.price = parseFloat(price);

    await productsCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: updateFields }
    );
    res.json({ success: true, message: "Product updated" });
  } catch (err) {
    console.error("Update product error:", err);
    res.status(500).json({ success: false });
  }
});

// REPLICATE API PROXY
app.post("/generate-image", async (req, res) => {
  try {
    const { prompt } = req.body;
    if (!prompt) return res.status(400).json({ error: "No prompt provided" });

    const replicate = new Replicate({
      auth: process.env.REPLICATE_API_TOKEN,
    });

    const output = await replicate.run(
      "stability-ai/sdxl:39ed52f2a78e934b3ba6e2a89f5b1c712de7dfea535525255b1aa35c5565e08b",
      {
        input: {
          prompt: prompt,
          width: 1024,
          height: 1024,
          refine: "expert_ensemble_refiner"
        }
      }
    );

    res.json({ imageUrl: output[0] });

  } catch (error) {
    console.error("Image generation error:", error);
    res.status(500).json({ error: "Failed to generate image" });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
