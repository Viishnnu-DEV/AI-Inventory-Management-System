const { GoogleGenerativeAI } = require("@google/generative-ai");
require("dotenv").config();

async function test() {
    console.log("Testing Gemini API with key:", process.env.GEMINI_API_KEY ? "Present" : "Missing");

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

    const modelsToTest = [
        "gemini-1.5-flash",
        "gemini-1.5-pro",
        "gemini-1.0-pro",
        "gemini-pro",
        "models/gemini-1.5-flash",
        "models/gemini-pro"
    ];

    for (const modelName of modelsToTest) {
        console.log(`\n--- Testing model: ${modelName} ---`);
        try {
            const model = genAI.getGenerativeModel({ model: modelName });
            const result = await model.generateContent("Hello, are you there?");
            const response = await result.response;
            console.log(`✅ SUCCESS with ${modelName}!`);
            console.log("Response:", response.text());
            return; // Stop if we find a working one
        } catch (err) {
            console.error(`❌ FAILED ${modelName}:`);
            console.error(err.message);
            if (err.response) {
                console.error("Status:", err.response.status);
                console.error("StatusText:", err.response.statusText);
            }
        }
    }
    console.log("\nAll models failed.");
}

test();
