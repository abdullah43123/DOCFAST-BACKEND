const mongoose = require("mongoose");

const visitSchema = new mongoose.Schema(
    {
        clinicId: { type: mongoose.Schema.Types.ObjectId, ref: "Clinic", required: true, index: true },
        patientId: { type: mongoose.Schema.Types.ObjectId, ref: "Patient", required: true, index: true },
        doctorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        appointmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Appointment", default: null },
        tokenNumber: { type: Number, required: true },
        visitDate: { type: Date, default: Date.now, index: true },
        consultationFee: { type: Number, default: 0 },
        paymentStatus: {
            type: String,
            enum: ["Unpaid", "Paid", "Partial"],
            default: "Unpaid",
        },
        status: {
            type: String,
            enum: ["Waiting", "In Progress", "Completed"],
            default: "Waiting",
        },
        registeredBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, 
    },
    { timestamps: true }
);

// Compound index for today's queue / dashboard
visitSchema.index({ clinicId: 1, visitDate: 1, status: 1 });

module.exports = mongoose.model("Visit", visitSchema);