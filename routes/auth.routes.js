const express = require("express");
const router = express.Router();
const authController = require("../controllers/auth.controller");
const { authenticate } = require("../middleware/auth");

router.post("/login", authController.login);

// NEW ROUTE: Triggered when user clicks the link in their email
router.get("/verify-email", authController.verifyEmail);

router.post("/refresh", authController.refreshToken);
router.post("/logout", authenticate, authController.logout);
router.get("/me", authenticate, authController.getMe);

module.exports = router;