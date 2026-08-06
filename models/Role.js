const mongoose = require("mongoose");

const roleSchema = new mongoose.Schema(
  {
    clinicId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Clinic",
      default: null, // null = global/system role
    },
    roleName: { type: String, required: true, trim: true },
    permissions: [{ type: String }],
    isSystemRole: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Prevent duplicate system roles
roleSchema.index({ roleName: 1, clinicId: 1 }, { unique: true });

module.exports = mongoose.model("Role", roleSchema);