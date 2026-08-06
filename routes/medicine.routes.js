const express = require("express");
const router = express.Router();
const medicineController = require("../controllers/medicine.controller");
const { authenticate, authorize, scopeToClinic } = require("../middleware/auth");

router.use(authenticate, scopeToClinic);

// Pharmacist & Clinic Admin
router.post("/", authorize("medicines.manage"), medicineController.createMedicine);
router.get("/", authorize("medicines.view"), medicineController.getMedicines);
router.put("/:id", authorize("medicines.manage"), medicineController.updateMedicine);// Add delete route
router.delete("/:id", authorize("medicines.manage"), medicineController.deleteMedicine);

module.exports = router;