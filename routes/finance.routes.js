const express = require("express");
const router = express.Router();
const financeController = require("../controllers/finance.controller");
const { authenticate, authorize, scopeToClinic } = require("../middleware/auth");

router.use(authenticate, scopeToClinic);

// Add transactions
router.post("/income", authorize("income.create"), financeController.addIncome);
router.post("/expense", authorize("expenses.create"), financeController.addExpense);

// View transactions & Dashboard
// CHANGE "finance.reports.view" to "finance.view" to match your seed.js!
router.get("/transactions", authorize("finance.view"), financeController.getTransactions);
router.get("/dashboard", authorize("finance.view"), financeController.getDashboard);

module.exports = router;