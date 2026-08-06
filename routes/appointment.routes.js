const express = require("express");
const router = express.Router();
const apptController = require("../controllers/appointment.controller");
const { authenticate, authorize, scopeToClinic } = require("../middleware/auth");

router.use(authenticate, scopeToClinic);

// Receptionist & Clinic Admin can create/view
router.post("/", authorize("appointments.create"), apptController.createAppointment);
router.get("/", authorize("appointments.view"), apptController.getAppointments);

module.exports = router;