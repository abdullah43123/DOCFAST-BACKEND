const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    clinicId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Clinic",
      index: true,
      default: null, // null for Super Admin
    },
    roleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Role",
      required: true,
    },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    username: { type: String, required: true, unique: true, trim: true },
    passwordHash: { type: String, required: true },
    phone: { type: String, trim: true },
    isActive: { type: Boolean, default: true },
    isVerified: { type: Boolean, default: false }, 
    lastLoginAt: { type: Date },
  },
  { timestamps: true }
);

// Compound unique: same email allowed across different clinics
userSchema.index({ clinicId: 1, email: 1 }, { unique: true });

module.exports = mongoose.model("User", userSchema);