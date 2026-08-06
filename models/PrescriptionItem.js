const mongoose = require("mongoose");

const prescriptionItemSchema = new mongoose.Schema(
  {
    prescriptionId: { type: mongoose.Schema.Types.ObjectId, ref: "Prescription", required: true, index: true }, // 1:N relation
    medicineId: { type: mongoose.Schema.Types.ObjectId, ref: "Medicine", required: true },
    dosage: String,       // e.g., "1 tablet"
    frequency: String,    // e.g., "3x daily"
    duration: String,     // e.g., "5 days"
    instructions: String, // e.g., "after meal"
  },
  { timestamps: true }
);

module.exports = mongoose.model("PrescriptionItem", prescriptionItemSchema);