const mongoose = require("mongoose");

const incomeSchema = new mongoose.Schema(
  {
    clinicId: { type: mongoose.Schema.Types.ObjectId, ref: "Clinic", required: true, index: true },
    source: {
      type: String,
      enum: ["Consultation", "Medicine Sale", "Other"], // Separates Clinic vs Pharmacy income
      required: true,
    },
    amount: { type: Number, required: true },
    referenceId: { type: mongoose.Schema.Types.ObjectId, default: null }, // Soft ref to visit or sale
    description: { type: String, trim: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

incomeSchema.index({ clinicId: 1, createdAt: 1 }); // For fast date-range reports

module.exports = mongoose.model("Income", incomeSchema);