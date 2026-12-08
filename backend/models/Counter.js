// models/Counter.js
//
// Atomic sequence counters (used for sequential invoice numbers under concurrency).

const mongoose = require("mongoose");

const counterSchema = new mongoose.Schema(
    {
        _id: {
            type: String,
            required: true,
        },
        seq: {
            type: Number,
            default: 0,
            min: 0,
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model("Counter", counterSchema);
