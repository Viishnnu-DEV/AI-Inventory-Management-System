const fetch = require('node-fetch');

const API_URL = "http://localhost:5000/products";

const products = [
    {
        name: "Acid Wash T-Shirt",
        price: 500,
        image: "http://pasolid.com/cdn/shop/files/0W2A4204.jpg?v=1719202417",
        category: "T-Shirt"
    },
    {
        name: "Half Sleeve Shirt",
        price: 600,
        image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTUyPBY-PnGcj0BwtsS1xnmst6-gk8DEZxPnQ&s",
        category: "Shirt"
    },
    {
        name: "Five Sleeve T-Shirt",
        price: 500,
        image: "https://tse2.mm.bing.net/th/id/OIP.HfCZDbsVmbga6tzIH33WNQHaJ4?cb=ucfimg2",
        category: "T-Shirt"
    },
    {
        name: "Full Sleeve Shirt",
        price: 700,
        image: "https://tse3.mm.bing.net/th/id/OIP.RnSU8FJp0IjQU9qE2FyJnwHaHa?pid=Api",
        category: "Shirt"
    }
];

async function seedProducts() {
    console.log("Starting to seed products...");
    for (const product of products) {
        try {
            const response = await fetch(API_URL, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(product),
            });
            const data = await response.json();
            if (data.success) {
                console.log(`Added: ${product.name}`);
            } else {
                console.error(`Failed to add ${product.name}: ${data.message}`);
            }
        } catch (error) {
            console.error(`Error adding ${product.name}:`, error.message);
        }
    }
    console.log("Seeding complete.");
}

seedProducts();
