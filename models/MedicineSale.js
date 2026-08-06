const mongoose = require("mongoose");

const medicineSaleSchema = new mongoose.Schema(
  {
    clinicId: { type: mongoose.Schema.Types.ObjectId, ref: "Clinic", required: true, index: true },
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "Patient", default: null }, // Nullable for walk-ins
    soldBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    totalAmount: { type: Number, required: true, default: 0 },
    paymentMethod: { type: String, enum: ["Cash", "Card", "Online"], default: "Cash" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("MedicineSale", medicineSaleSchema);