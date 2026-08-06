    const mongoose = require("mongoose");

    const diagnosisSchema = new mongoose.Schema(
    {
        visitId: { type: mongoose.Schema.Types.ObjectId, ref: "Visit", required: true, index: true }, // 1:N relation
        doctorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        diagnosisText: { type: String, required: true, trim: true },
        notes: String,
        followUpDate: Date,
    },
    { timestamps: true }
    );

    module.exports = mongoose.model("Diagnosis", diagnosisSchema);