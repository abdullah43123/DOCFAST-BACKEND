const Visit = require("../models/Visit");
const Vital = require("../models/Vital");
const Diagnosis = require("../models/Diagnosis");
const Prescription = require("../models/Prescription");
const PrescriptionItem = require("../models/PrescriptionItem");
const mongoose = require("mongoose");

// Helper to verify visit belongs to doctor's clinic
async function verifyVisit(visitId, clinicId) {
  const visit = await Visit.findOne({ _id: visitId, clinicId });
  if (!visit) throw new Error("Visit not found in your clinic");
  return visit;
}

// 1. VITALS (Create or Update)
exports.saveVitals = async (req, res) => {
  try {
    const clinicId = req.user.clinicId;
    const { visitId } = req.params;
    await verifyVisit(visitId, clinicId);

    // findOneAndUpdate with upsert creates if not exists, updates if exists
    const vitals = await Vital.findOneAndUpdate(
      { visitId },
      { ...req.body },
      { new: true, upsert: true, runValidators: true }
    );

    // Real-time: Notify clinic (e.g., pharmacy or reception can see vitals taken)
    const io = req.app.get("io");
    io.to(`clinic_${clinicId}`).emit("vitals_saved", { visitId, vitals });

    res.json({ message: "Vitals saved successfully", vitals });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message || "Server error" });
  }
};

// 2. DIAGNOSIS (Add new diagnosis to the visit)
exports.addDiagnosis = async (req, res) => {
  try {
    const clinicId = req.user.clinicId;
    const { visitId } = req.params;
    await verifyVisit(visitId, clinicId);

    const diagnosis = await Diagnosis.create({
      visitId,
      doctorId: req.user.userId,
      diagnosisText: req.body.diagnosisText,
      notes: req.body.notes,
      followUpDate: req.body.followUpDate,
    });

    const io = req.app.get("io");
    io.to(`clinic_${clinicId}`).emit("diagnosis_added", { visitId, diagnosis });

    res.status(201).json({ message: "Diagnosis added", diagnosis });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// 3. PRESCRIPTION (Create prescription + items together using a Transaction)
exports.createPrescription = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const clinicId = req.user.clinicId;
    const { visitId } = req.params;
    const { items, notes } = req.body; // items is an array of medicines

    await verifyVisit(visitId, clinicId);

    // 1. Create or Find Prescription (1 visit = 1 prescription)
    let prescription = await Prescription.findOne({ visitId });
    if (!prescription) {
      prescription = await Prescription.create([{ visitId, doctorId: req.user.userId, notes }], { session });
      prescription = prescription[0];
    } else {
      // If it already exists, just update notes
      prescription.notes = notes || prescription.notes;
      await prescription.save({ session });
    }

    // 2. Create Prescription Items
    if (items && items.length > 0) {
      const itemsToInsert = items.map(item => ({
        prescriptionId: prescription._id,
        medicineId: item.medicineId,
        dosage: item.dosage,
        frequency: item.frequency,
        duration: item.duration,
        instructions: item.instructions,
      }));
      await PrescriptionItem.insertMany(itemsToInsert, { session });
    }

    await session.commitTransaction();
    session.endSession();

    // Real-time: Notify pharmacy that a prescription is ready
    const io = req.app.get("io");
    io.to(`clinic_${clinicId}`).emit("prescription_created", { visitId, prescriptionId: prescription._id });

    res.status(201).json({ message: "Prescription saved successfully", prescriptionId: prescription._id });
  } catch (err) {
    await session.abortTransaction();
    session.endSession();
    console.error(err);
    res.status(500).json({ message: "Server error during prescription creation" });
  }
};

// 4. GET FULL CLINICAL RECORD (For Doctor's review)
exports.getVisitClinicalData = async (req, res) => {
  try {
    const clinicId = req.user.clinicId;
    const { visitId } = req.params;
    await verifyVisit(visitId, clinicId);

    const vitals = await Vital.findOne({ visitId });
    const diagnoses = await Diagnosis.find({ visitId }).populate("doctorId", "fullName");
    
    const prescription = await Prescription.findOne({ visitId });
    let prescriptionItems = [];
    if (prescription) {
      prescriptionItems = await PrescriptionItem.find({ prescriptionId: prescription._id }).populate("medicineId", "medicineName");
    }

    res.json({
      vitals,
      diagnoses,
      prescription: prescription ? { ...prescription.toObject(), items: prescriptionItems } : null,
    });
  } catch (err) {
    res.status(500).json({ message: err.message || "Server error" });
  }
};

// 3. PRESCRIPTION (Create prescription + items together using a Transaction)
exports.createPrescription = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const clinicId = req.user.clinicId;
    const { visitId } = req.params;
    const { items, notes } = req.body; // items is an array of medicines

    const visit = await verifyVisit(visitId, clinicId);

    // 1. Create or Find Prescription (1 visit = 1 prescription)
    let prescription = await Prescription.findOne({ visitId });
    if (!prescription) {
      prescription = await Prescription.create([{ visitId, doctorId: req.user.userId, notes }], { session });
      prescription = prescription[0];
    } else {
      // If it already exists, just update notes
      prescription.notes = notes || prescription.notes;
      await prescription.save({ session });
    }

    // 2. Create Prescription Items
    if (items && items.length > 0) {
      const itemsToInsert = items.map(item => ({
        prescriptionId: prescription._id,
        medicineId: item.medicineId,
        dosage: item.dosage,
        frequency: item.frequency,
        duration: item.duration,
        instructions: item.instructions,
      }));
      await PrescriptionItem.insertMany(itemsToInsert, { session });
    }

    // 3. UPDATE VISIT STATUS TO COMPLETED (ADDED LOGIC)
    visit.status = "Completed";
    await visit.save({ session });

    await session.commitTransaction();
    session.endSession();

    // Real-time: Notify pharmacy that a prescription is ready & Queue that visit is completed
    const io = req.app.get("io");
    io.to(`clinic_${clinicId}`).emit("prescription_created", { visitId, prescriptionId: prescription._id });
    io.to(`clinic_${clinicId}`).emit("visit_status_updated", visit); // This will remove it from the queue

    res.status(201).json({ message: "Prescription saved successfully & Visit Completed", prescriptionId: prescription._id });
  } catch (err) {
    await session.abortTransaction();
    session.endSession();
    console.error(err);
    res.status(500).json({ message: "Server error during prescription creation" });
  }
};