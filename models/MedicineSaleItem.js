// const mongoose = require("mongoose");

// const medicineSaleItemSchema = new mongoose.Schema(
//   {
//     saleId: { type: mongoose.Schema.Types.ObjectId, ref: "MedicineSale", required: true, index: true },
//     medicineId: { type: mongoose.Schema.Types.ObjectId, ref: "Medicine", required: true },
//     quantity: { type: Number, required: true },
//     unitPrice: { type: Number, required: true }, // Price at the time of sale
//     subtotal: { type: Number, required: true },
//   },
//   { timestamps: true }
// );

// module.exports = mongoose.model("MedicineSaleItem", medicineSaleItemSchema);
const mongoose = require("mongoose");

const medicineSaleItemSchema = new mongoose.Schema(
  {
    saleId: { type: mongoose.Schema.Types.ObjectId, ref: "MedicineSale", required: true, index: true },
    medicineId: { type: mongoose.Schema.Types.ObjectId, ref: "Medicine", required: true },
    quantity: { type: Number, required: true }, // Number of items OR packets sold
    unitType: { type: String, enum: ["Item", "Packet"], default: "Item" }, // <--- ADD THIS
    unitPrice: { type: Number, required: true }, // Price at the time of sale
    subtotal: { type: Number, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("MedicineSaleItem", medicineSaleItemSchema);