// const mongoose = require("mongoose");

// const medicineSchema = new mongoose.Schema(
//   {
//     clinicId: { type: mongoose.Schema.Types.ObjectId, ref: "Clinic", required: true, index: true },
//     medicineCode: { type: String, required: true, index: true },
//     medicineName: { type: String, required: true, trim: true },
//     category: { type: String, trim: true },
//     purchasePrice: { type: Number, default: 0 },
//     salePrice: { type: Number, required: true, default: 0 },
//     stock: { type: Number, required: true, default: 0 },
//     minimumStock: { type: Number, default: 10 }, // For low stock alerts
//     expiryDate: { type: Date, index: true }, // For expiry alerts
//   },
//   { timestamps: true }
// );

// // Text index for fast pharmacy billing search
// medicineSchema.index({ clinicId: 1, medicineName: "text" });

// module.exports = mongoose.model("Medicine", medicineSchema);


const mongoose = require("mongoose");

const MedicineSchema = new mongoose.Schema({
  clinicId: { type: mongoose.Schema.Types.ObjectId, ref: "Clinic", required: true },
  medicineCode: { type: String, required: true },
  medicineName: { type: String, required: true },
  category: { type: String, default: "General" },
  expiryDate: { type: Date },
  minimumStock: { type: Number, default: 10 }, // Alert threshold (in individual items)

  // --- PACKING & STOCK ---
  packetSize: { type: Number, default: 1, required: true }, // e.g., 10 tablets per packet
  stock: { type: Number, default: 0, required: true },      // TOTAL individual items in inventory

  // --- PRICING ---
  purchasePricePerPacket: { type: Number, default: 0 }, // Cost price per packet
  salePricePerItem: { type: Number, default: 0 },        // Sale price per individual pill
  salePricePerPacket: { type: Number, default: 0 },      // Sale price per whole packet
});

module.exports = mongoose.model("Medicine", MedicineSchema);