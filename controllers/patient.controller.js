const Patient = require("../models/Patient");
const generatePatientCode = require("../utils/generatePatientCode");
const Visit = require("../models/Visit");
const Diagnosis = require("../models/Diagnosis");
const Prescription = require("../models/Prescription");
const PrescriptionItem = require("../models/PrescriptionItem");

// 1. ADD PATIENT
exports.createPatient = async (req, res) => {
  try {
    // Super Admin must pass clinicId in body, Clinic Staff auto-uses their own
    const clinicId = req.user.role === "Super Admin" ? req.body.clinicId : req.user.clinicId;

    if (!clinicId) {
      return res.status(400).json({ message: "Clinic ID is required" });
    }

    const patientCode = await generatePatientCode(clinicId);

    const patient = await Patient.create({
      ...req.body,
      clinicId,
      patientCode,
      createdBy: req.user.userId, // <--- ADD THIS LINE
    });

    // Real-time: Notify the specific clinic that a new patient arrived
    const io = req.app.get("io");
    io.to(`clinic_${clinicId}`).emit("new_patient_created", patient);

    res.status(201).json({ message: "Patient created successfully", patient });
  } catch (err) {
    console.error("Create Patient Error:", err);
    if (err.code === 11000) {
      return res.status(409).json({ message: "Patient with this phone/code already exists in this clinic" });
    }
    res.status(500).json({ message: "Server error" });
  }
};

// 2. SEARCH & LIST PATIENTS
exports.getPatients = async (req, res) => {
  try {
    const clinicId = req.user.role === "Super Admin" ? req.query.clinicId : req.user.clinicId;
    const { search } = req.query;

    let query = { clinicId };

    // --- NEW LOGIC: If Doctor, only show their patients ---
    if (req.user.role === "Doctor") {
      // 1. Find all visits where this doctor is assigned
      const visits = await Visit.find({ doctorId: req.user.userId }).select("patientId");

      // 2. Extract unique patient IDs from those visits
      const patientIds = [...new Set(visits.map(v => v.patientId.toString()))];

      // 3. Restrict the patient query to only these IDs
      query._id = { $in: patientIds };
    }

    // Search by Name, Phone, or Patient Code
    if (search) {
      query.$or = [
        { fullName: { $regex: search, $options: "i" } },
        { phone: { $regex: search, $options: "i" } },
        { patientCode: { $regex: search, $options: "i" } },
      ];
    }

    const patients = await Patient.find(query)
      .sort({ createdAt: -1 })
      .limit(100)
      .populate({
        path: "createdBy",
        select: "fullName",
        populate: { path: "roleId", select: "roleName" }
      });

    res.json({ count: patients.length, patients });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// 4. EDIT PATIENT
exports.updatePatient = async (req, res) => {
  try {
    const clinicId = req.user.role === "Super Admin" ? req.body.clinicId : req.user.clinicId;

    const patient = await Patient.findOneAndUpdate(
      { _id: req.params.id, clinicId: clinicId }, // Ensure isolation
      req.body,
      { new: true, runValidators: true }
    );

    if (!patient) {
      return res.status(404).json({ message: "Patient not found or unauthorized" });
    }

    // Real-time: Notify clinic of patient update
    const io = req.app.get("io");
    io.to(`clinic_${clinicId}`).emit("patient_updated", patient);

    res.json({ message: "Patient updated successfully", patient });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};


exports.getPatientById = async (req, res) => {
  try {
    const clinicId = req.user.role === "Super Admin" ? req.query.clinicId : req.user.clinicId;

    const patient = await Patient.findOne({
      _id: req.params.id,
      clinicId: clinicId, // Ensure isolation
    });

    if (!patient) {
      return res.status(404).json({ message: "Patient not found in your clinic" });
    }

    // Fetch all visits for this patient, sorted by newest first
    const visits = await Visit.find({ patientId: patient._id, clinicId })
      .populate("doctorId", "fullName")
      .sort({ visitDate: -1 });

    // Fetch diagnoses and prescriptions for each visit
    const history = await Promise.all(visits.map(async (visit) => {
      const diagnoses = await Diagnosis.find({ visitId: visit._id });

      const prescription = await Prescription.findOne({ visitId: visit._id });
      let prescriptionItems = [];
      if (prescription) {
        prescriptionItems = await PrescriptionItem.find({ prescriptionId: prescription._id })
          .populate("medicineId", "medicineName"); // Get medicine name
      }

      return {
        _id: visit._id,
        visitDate: visit.visitDate,
        tokenNumber: visit.tokenNumber,
        doctor: visit.doctorId,
        diagnoses: diagnoses,
        prescriptionItems: prescriptionItems
      };
    }));

    res.json({ patient, history });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// 5. DELETE PATIENT
exports.deletePatient = async (req, res) => {
  try {
    const clinicId = req.user.role === "Super Admin" ? req.query.clinicId : req.user.clinicId;
    const patient = await Patient.findOneAndDelete({ _id: req.params.id, clinicId });

    if (!patient) return res.status(404).json({ message: "Patient not found" });

    const io = req.app.get("io");
    io.to(`clinic_${clinicId}`).emit("patient_updated", { deleted: true, _id: patient._id });

    res.json({ message: "Patient deleted successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};