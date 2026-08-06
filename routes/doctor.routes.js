const express = require("express");
const router = express.Router();
const doctorController = require("../controllers/doctor.controller");
const { authenticate, authorize, scopeToClinic } = require("../middleware/auth");

router.use(authenticate, scopeToClinic);

// Vitals
router.post("/visits/:visitId/vitals", authorize("visits.update"), doctorController.saveVitals);

// Diagnosis
router.post("/visits/:visitId/diagnosis", authorize("diagnoses.create"), doctorController.addDiagnosis);

// Prescription
router.post("/visits/:visitId/prescription", authorize("prescriptions.create"), doctorController.createPrescription);

// Get all clinical data for a visit
router.get("/visits/:visitId/clinical-data", authorize("visits.view"), doctorController.getVisitClinicalData);

module.exports = router;