// scripts/seedTemplates.js
//
// Run: node scripts/seedTemplates.js [--force]

require("dotenv").config({ quiet: true });
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const { seedDefaultTemplates } = require("../utils/seedTemplates");

const run = async () => {
    const force = process.argv.includes("--force");

    await connectDB();
    const seeded = await seedDefaultTemplates({ force });

    console.log(`Seeded ${seeded.length} marketplace templates (force=${force}):`);
    seeded.forEach((t) => {
        console.log(` - ${t.name} (${t.slug}) | ${t.isFree ? "Free" : `₹${t.price / 100}`}`);
    });

    await mongoose.disconnect();
};

run().catch((err) => {
    console.error("Failed to seed templates:", err);
    process.exit(1);
});
