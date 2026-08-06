const mongoose = require("mongoose");

const patientSchema = new mongoose.Schema(
    {
        clinicId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Clinic",
            required: true,
            index: true,
        },
        patientCode: { type: String, required: true, index: true }, // e.g., PT-0001
        fullName: { type: String, required: true, trim: true },
        gender: { type: String, enum: ["Male", "Female", "Other"], default: "Male" },
        dob: { type: Date },
        age: { type: Number },
        phone: { type: String, required: true, trim: true },
        cnic: { type: String, trim: true },
        bloodGroup: { type: String, enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "Unknown"], default: "Unknown" },
        address: { type: String, trim: true },
        allergies: [{ type: String }],
        emergencyContact: { type: String, trim: true },
        remarks: { type: String, trim: true },
        createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, // Who registered the patient
    },
    { timestamps: true }
);

// Compound indexes for fast lookups & multi-tenant uniqueness
patientSchema.index({ clinicId: 1, patientCode: 1 }, { unique: true });
patientSchema.index({ clinicId: 1, phone: 1 });
patientSchema.index({ fullName: "text" }); // Text index for name search

module.exports = mongoose.model("Patient", patientSchema);