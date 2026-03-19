const { MongoClient, ObjectId } = require("mongodb");
require("dotenv").config();

const uri = "mongodb+srv://EventEasy:vishnu2146@cluster0.ycoma0f.mongodb.net/?retryWrites=true&w=majority";
const client = new MongoClient(uri);

async function migrate() {
    try {
        await client.connect();
        console.log("Connected to MongoDB for migration...");
        const db = client.db("CustomStudio");
        const productsCollection = db.collection("products");

        const products = await productsCollection.find({}).toArray();
        let updatedCount = 0;

        for (const p of products) {
            let needsUpdate = false;
            let newStock = p.stock || {};

            // Check if stock is missing or empty
            if (!p.stock || Object.keys(p.stock).length === 0) {
                newStock = { XS: 0, S: 0, M: 0, L: 0, XL: 0 };
                needsUpdate = true;
            } else {
                // Check for missing keys in existing stock object
                ["XS", "S", "M", "L", "XL"].forEach(size => {
                    if (newStock[size] === undefined || newStock[size] === null) {
                        newStock[size] = 0;
                        needsUpdate = true;
                    }
                });
            }

            if (needsUpdate) {
                await productsCollection.updateOne(
                    { _id: p._id },
                    { $set: { stock: newStock } }
                );
                updatedCount++;
                console.log(`Updated product: ${p.name}`);
            }
        }

        console.log(`Migration complete. Updated ${updatedCount} products.`);

    } catch (err) {
        console.error("Migration failed:", err);
    } finally {
        await client.close();
    }
}

migrate();
