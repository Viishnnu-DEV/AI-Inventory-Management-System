const express = require("express");
const { MongoClient } = require("mongodb");

const app = express();
app.use(express.json());

const PORT = 5000;

// 🔹 MongoDB connection
const uri = "mongodb+srv://EventEasy:vishnu2146@cluster0.ycoma0f.mongodb.net/";
const client = new MongoClient(uri);

let usersCollection;

async function connectDB() {
  await client.connect();
  const db = client.db("CustomStudio");
  usersCollection = db.collection("users");
  console.log("MongoDB connected");
}

connectDB();

// 🔹 Root test
app.get("/", (req, res) => {
  res.send("Backend running");
});

// 🔹 Signup API
app.post("/signup", async (req, res) => {
  await usersCollection.insertOne(req.body);
  res.json({ success: true });
});

app.listen(PORT, () => {
  console.log("Server running on port", PORT);
});
