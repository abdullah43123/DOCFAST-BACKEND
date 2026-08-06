const mongoose = require("mongoose");

const prescriptionSchema = new mongoose.Schema(
  {
    visitId: { type: mongoose.Schema.Types.ObjectId, ref: "Visit", required: true, unique: true }, // 1:1 relation
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    notes: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model("Prescription", prescriptionSchema);