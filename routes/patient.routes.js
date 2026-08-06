const express = require("express");
const router = express.Router();
const patientController = require("../controllers/patient.controller");
const { authenticate, authorize, scopeToClinic } = require("../middleware/auth");

// All routes are protected
router.use(authenticate, scopeToClinic);

// Routes
router.post("/", authorize("patients.create"), patientController.createPatient);
router.get("/", authorize("patients.view"), patientController.getPatients);
router.get("/:id", authorize("patients.view"), patientController.getPatientById);
router.put("/:id", authorize("patients.update"), patientController.updatePatient);
router.delete("/:id", authenticate, authorize("patients.update"), patientController.deletePatient);

module.exports = router;