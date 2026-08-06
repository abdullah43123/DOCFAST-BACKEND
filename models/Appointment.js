const mongoose = require("mongoose");

const appointmentSchema = new mongoose.Schema(
  {
    clinicId: { type: mongoose.Schema.Types.ObjectId, ref: "Clinic", required: true, index: true },
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "Patient", required: true },
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    appointmentDate: { type: Date, required: true },
    appointmentTime: { type: String, required: true },
    status: {
      type: String,
      enum: ["Scheduled", "Completed", "Cancelled", "Visit Created"],
      default: "Scheduled",
    },
    notes: { type: String, trim: true },
  },
  { timestamps: true }
);

// Compound index for fast daily schedule lookups
appointmentSchema.index({ clinicId: 1, appointmentDate: 1 });

module.exports = mongoose.model("Appointment", appointmentSchema);