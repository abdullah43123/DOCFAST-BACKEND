const mongoose = require("mongoose");

const vitalSchema = new mongoose.Schema(
  {
    visitId: { type: mongoose.Schema.Types.ObjectId, ref: "Visit", required: true, unique: true }, // 1:1 relation
    bloodPressure: String,
    pulse: String,
    temperature: String,
    oxygenLevel: String,
    weight: Number,
    height: Number,
    notes: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model("Vital", vitalSchema);