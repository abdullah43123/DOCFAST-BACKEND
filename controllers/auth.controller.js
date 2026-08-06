const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const RefreshToken = require("../models/RefreshToken");

// ---------------- LOGIN ----------------
exports.login = async (req, res) => {
  console.log("LOGIN ROUTE HIT");
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ message: "Username and password are required" });
    }

    const user = await User.findOne({ username, isActive: true }).populate("roleId");
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // BLOCK LOGIN IF NOT VERIFIED
    if (!user.isVerified) {
      return res.status(403).json({
        message: "Please verify your email address before logging in."
      });
    }

    const payload = {
      userId: user._id,
      clinicId: user.clinicId,
      role: user.roleId.roleName,
      permissions: user.roleId.permissions,
      fullName: user.fullName,
    };

    const accessToken = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_ACCESS_EXPIRY || "15m",
    });

    const refreshToken = jwt.sign(
      { userId: user._id },
      process.env.JWT_REFRESH_SECRET,
      { expiresIn: process.env.JWT_REFRESH_EXPIRY || "7d" }
    );

    await RefreshToken.create({
      userId: user._id,
      token: await bcrypt.hash(refreshToken, 10),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    user.lastLoginAt = new Date();
    await user.save();

    res.json({
      message: "Login successful",
      accessToken,
      refreshToken,
      user: payload,
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: "Server error during login" });
  }
};

// ---------------- VERIFY EMAIL ----------------
exports.verifyEmail = async (req, res) => {
  try {
    const { token } = req.query;
    if (!token) {
      return res.status(400).send("Invalid or missing token");
    }

    // Verify the JWT token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId);

    if (!user) {
      return res.status(404).send("User not found");
    }

    if (user.isVerified) {
      // Already verified, just redirect to home
      return res.redirect(process.env.FRONTEND_URL);
    }

    // Mark as verified
    user.isVerified = true;
    await user.save();

    // Redirect to frontend home page after successful verification
    return res.redirect(process.env.FRONTEND_URL);

  } catch (err) {
    console.error("Email verification error:", err);
    return res.status(400).send("Invalid or expired verification link");
  }
};

// ---------------- REFRESH TOKEN ----------------
exports.refreshToken = async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ message: "Refresh token required" });
    }

    let decoded;
    try {
      decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    } catch (err) {
      return res.status(401).json({ message: "Invalid or expired refresh token" });
    }

    const user = await User.findById(decoded.userId).populate("roleId");
    if (!user || !user.isActive) {
      return res.status(401).json({ message: "User not found or inactive" });
    }

    // Check that this refresh token exists in DB
    const storedTokens = await RefreshToken.find({ userId: user._id });
    let matched = false;
    for (const t of storedTokens) {
      if (await bcrypt.compare(refreshToken, t.token)) {
        matched = true;
        // Rotate: delete the used token
        await t.deleteOne();
        break;
      }
    }
    if (!matched) {
      return res.status(401).json({ message: "Refresh token not recognized" });
    }

    const payload = {
      userId: user._id,
      clinicId: user.clinicId,
      role: user.roleId.roleName,
      permissions: user.roleId.permissions,
      fullname: user.fullName,
    };

    const newAccessToken = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_ACCESS_EXPIRY || "15m",
    });

    const newRefreshToken = jwt.sign(
      { userId: user._id },
      process.env.JWT_REFRESH_SECRET,
      { expiresIn: process.env.JWT_REFRESH_EXPIRY || "7d" }
    );

    await RefreshToken.create({
      userId: user._id,
      token: await bcrypt.hash(newRefreshToken, 10),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    res.json({
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    });
  } catch (err) {
    console.error("Refresh error:", err);
    res.status(500).json({ message: "Server error during token refresh" });
  }
};

// ---------------- LOGOUT ----------------
exports.logout = async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ message: "Refresh token required" });
    }

    const storedTokens = await RefreshToken.find({ userId: req.user.userId });
    for (const t of storedTokens) {
      if (await bcrypt.compare(refreshToken, t.token)) {
        await t.deleteOne();
        break;
      }
    }
    res.json({ message: "Logged out successfully" });
  } catch (err) {
    res.status(500).json({ message: "Logout failed" });
  }
};

// ---------------- GET CURRENT USER ----------------
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId)
      .populate("roleId")
      .select("-passwordHash");

    if (!user) return res.status(404).json({ message: "User not found" });

    res.json({ user });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};