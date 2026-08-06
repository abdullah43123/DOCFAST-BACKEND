const mongoose = require("mongoose");

const clinicSchema = new mongoose.Schema(
  {
    clinicCode: { type: String, unique: true, required: true, uppercase: true },
    clinicName: { type: String, required: true, trim: true },
    ownerName: { type: String, trim: true },
    phone: { type: String, trim: true },
    email: { type: String, trim: true, lowercase: true },
    address: { type: String, trim: true },
    subscriptionPlan: {
      type: String,
      enum: ["trial", "basic", "pro", "enterprise"],
      default: "trial",
    },
    subscriptionExpiry: { type: Date },
    isActive: { type: Boolean, default: true, index: true },
    isVerified: {
      type: Boolean,
      default: true,
    },
    isPaid: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Clinic", clinicSchema);