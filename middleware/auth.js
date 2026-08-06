const jwt = require("jsonwebtoken");

/**
 * Layer 1 — Verify JWT access token
 */
function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ message: "No token provided" });
  }
  const token = header.split(" ")[1];
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}

/**
 * Layer 2 + 3 — Role + Permission check (supports wildcards)
 * authorize("patients.create")  → matches "patients.create", "patients.*", "*"
 */
function authorize(requiredPermission) {
  return (req, res, next) => {
    const permissions = req.user.permissions || [];
    const allowed = permissions.some(
      (p) =>
        p === "*" ||
        p === requiredPermission ||
        (p.endsWith(".*") && requiredPermission.startsWith(p.replace(".*", "")))
    );
    if (!allowed) {
      return res.status(403).json({ message: "Forbidden: insufficient permission" });
    }
    next();
  };
}

/**
 * Auto-scope queries to logged-in user's clinic
 * Super Admin sees everything
 */
function scopeToClinic(req, res, next) {
  if (req.user.role !== "Super Admin") {
    req.clinicFilter = { clinicId: req.user.clinicId };
  } else {
    req.clinicFilter = {};
  }
  next();
}

module.exports = { authenticate, authorize, scopeToClinic };