const { MongoClient } = require("mongodb");
require("dotenv").config();

const uri = "mongodb+srv://EventEasy:vishnu2146@cluster0.ycoma0f.mongodb.net/?retryWrites=true&w=majority";
const client = new MongoClient(uri);

async function createAdmin() {
    try {
        await client.connect();
        const db = client.db("CustomStudio");
        const usersCollection = db.collection("users");

        const adminUser = {
            name: "Admin User",
            email: "admin@customstudio.com",
            password: "adminpassword123", // Simple password as requested
            role: "admin",
            createdAt: new Date(),
        };

        // Upsert: Update if exists, Insert if not
        const result = await usersCollection.updateOne(
            { email: adminUser.email },
            { $set: adminUser },
            { upsert: true }
        );

        console.log("Admin user created/updated:", result);
    } catch (err) {
        console.error("Error creating admin:", err);
    } finally {
        await client.close();
    }
}

createAdmin();
