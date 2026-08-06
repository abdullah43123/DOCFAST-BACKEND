const mongoose = require("mongoose");

const expenseSchema = new mongoose.Schema(
  {
    clinicId: { type: mongoose.Schema.Types.ObjectId, ref: "Clinic", required: true, index: true },
    department: {
      type: String,
      enum: ["Clinic", "Pharmacy", "General"], // SEPARATES Pharmacy and Clinic expenses!
      default: "General",
    },
    category: {
      type: String,
      enum: ["Rent", "Electricity", "Internet", "Salary", "Maintenance", "Inventory Purchase", "Other"],
      required: true,
    },
    amount: { type: Number, required: true },
    description: { type: String, trim: true },
    expenseDate: { type: Date, default: Date.now },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

expenseSchema.index({ clinicId: 1, createdAt: 1 });

module.exports = mongoose.model("Expense", expenseSchema);