const express = require("express");
const router = express.Router();
const visitController = require("../controllers/visit.controller");
const { authenticate, authorize, scopeToClinic } = require("../middleware/auth");
const { createVisit, getTodayVisits, getDoctors, getVisits } = require("../controllers/visit.controller");

router.use(authenticate, scopeToClinic);

// Receptionist creates visit & generates receipt
router.get("/", authenticate, authorize("visits.view"), getVisits);
router.post("/", authorize("visits.create"), visitController.createVisit);
router.get("/", authorize("visits.view"), visitController.getTodayVisits);
router.get("/:id/receipt", authorize("visits.view"), visitController.getVisitReceipt);

// Doctor updates visit status
router.put("/:id/status", authorize("visits.update"), visitController.updateVisitStatus);
router.get("/doctors", authenticate, authorize("visits.create"), getDoctors);
router.delete("/:id", authenticate, authorize("visits.create"), visitController.deleteVisit);

module.exports = router;
// const express = require("express");
// const router = express.Router();
// const { authenticate, authorize } = require("../middleware/auth");
// const { createVisit, getVisits, getDoctors } = require("../controllers/visit.controller");

// router.get("/", authenticate, authorize("visits.view"), getVisits);
// router.get("/doctors", authenticate, getDoctors);
// router.post("/", authenticate, authorize("visits.create"), createVisit);

// module.exports = router;