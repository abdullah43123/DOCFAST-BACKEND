const express = require("express");
const router = express.Router();
const saleController = require("../controllers/medicineSale.controller");
const { authenticate, authorize, scopeToClinic } = require("../middleware/auth");

router.use(authenticate, scopeToClinic);

// Pharmacist creates sales, Accountant views them
router.post("/", authorize("medicineSales.create"), saleController.createSale);
router.get("/", authorize("medicineSales.view"), saleController.getSales);
router.get("/:id/receipt", authorize("medicineSales.view"), saleController.getSaleReceipt);

module.exports = router;