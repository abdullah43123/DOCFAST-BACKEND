const express = require("express");
const router = express.Router();
const superadminController = require("../controllers/superadmin.controller");
const { authenticate, authorize, scopeToClinic } = require("../middleware/auth");
const { getDashboardStats } = require("../controllers/superadmin.controller");  

// Only Super Admin can onboard a new clinic
router.post(
  "/onboard-clinic",
  authenticate,
  authorize("*"),
  superadminController.onboardClinic
);

// Clinic Admin creates staff (scoped to own clinic)
router.post(
  "/users",
  authenticate,
  authorize("users.create"),
  scopeToClinic,
  superadminController.createUser
);

// List users in own clinic
router.get(
  "/users",
  authenticate,
  authorize("users.create"),
  scopeToClinic,
  superadminController.listUsers
);

// Get all clinics for dropdown
router.get(
  "/clinics",
  authenticate,
  authorize("*"), // Super Admin only
  superadminController.listClinics
);

// Update clinic payment status
router.put("/clinics/:id",authenticate,authorize("*"),superadminController.updateClinicPayment);
router.get("/dashboard", authenticate, authorize("*"), getDashboardStats);

module.exports = router;
