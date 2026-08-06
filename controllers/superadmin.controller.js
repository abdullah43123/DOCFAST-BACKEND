const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken"); // NEW IMPORT
const Clinic = require("../models/Clinic");
const Role = require("../models/Role");
const User = require("../models/User");
const generateClinicCode = require("../utils/generateClinicCode");
const sendEmail = require("../utils/sendEmail"); // NEW IMPORT

// Helper function to send verification email
async function sendVerificationEmail(user) {
  const emailToken = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, {
    expiresIn: "1d", // Link valid for 1 day
  });

  const verificationUrl = `${process.env.APP_URL}/api/auth/verify-email?token=${emailToken}`;

  const html = `
    <h2>Welcome to DocEase!</h2>
    <p>Hello ${user.fullName},</p>
    <p>Please verify your email address to activate your account and start using the system.</p>
    <a href="${verificationUrl}" style="padding: 10px 20px; background-color: #2563eb; color: white; text-decoration: none; border-radius: 5px;">Verify My Email</a>
    <p>If the button doesn't work, copy and paste this link into your browser:</p>
    <p>${verificationUrl}</p>
  `;

  await sendEmail(user.email, "DocEase - Verify Your Email Address", html);
}

// Super Admin onboards a new clinic + its Clinic Admin
exports.onboardClinic = async (req, res) => {
  try {
    const { clinicName, ownerName, phone, email, address, adminUsername, adminPassword } = req.body;

    if (!clinicName || !ownerName || !adminUsername || !adminPassword || !email) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const clinic = await Clinic.create({
      clinicCode: await generateClinicCode(),
      clinicName, ownerName, phone, email, address,
      subscriptionPlan: "trial",
      isActive: true,
    });

    const adminRole = await Role.findOne({ roleName: "Clinic Admin", isSystemRole: true });

    const admin = await User.create({
      clinicId: clinic._id,
      roleId: adminRole._id,
      fullName: ownerName,
      email,
      username: adminUsername,
      passwordHash: await bcrypt.hash(adminPassword, 10),
      phone,
      isActive: true,
      isVerified: false, // Not verified yet
    });

    sendVerificationEmail(admin).catch((emailErr) => {
      console.error("Failed to send verification email:", emailErr.message);
    });

    const io = req.app.get("io");
    // Notify Super Admins that a new clinic was created
    io.to("super_admin_room").emit("new_clinic_created", clinic);

    res.status(201).json({
      message: "Clinic onboarded. Verification email sent.",
      clinic,
      admin: { id: admin._id, username: admin.username, email: admin.email },
    });
  } catch (err) {
    console.error("Onboard clinic error:", err);
    if (err.code === 11000) {
      return res.status(409).json({ message: "Duplicate field value", detail: err.keyValue });
    }
    res.status(500).json({ message: "Server error during clinic onboarding" });
  }
};


// Clinic Admin (or Super Admin) creates staff user
exports.createUser = async (req, res) => {
  try {
    const { fullName, email, username, password, phone, roleName, clinicId } = req.body;

    // SIMPLIFIED LOGIC:
    // If a clinicId is provided in the form, use it. 
    // Otherwise, fallback to the logged-in user's clinicId.
    const targetClinicId = clinicId || req.user.clinicId;

    if (!targetClinicId) {
      return res.status(400).json({ message: "Please select a clinic" });
    }

    const role = await Role.findOne({
      roleName,
      $or: [{ clinicId: targetClinicId }, { isSystemRole: true }],
    });
    if (!role) return res.status(404).json({ message: "Role not found" });

    const user = await User.create({
      clinicId: targetClinicId, // Now it will use the dropdown value!
      roleId: role._id,
      fullName,
      email,
      username,
      passwordHash: await bcrypt.hash(password, 10),
      phone,
      isActive: true,
      isVerified: true,
    });

    const io = req.app.get("io");
    // Notify everyone in that specific clinic that a new user joined
    io.to(`clinic_${targetClinicId}`).emit("new_user_created", user);

    res.status(201).json({
      message: "User created successfully.",
      user: { id: user._id, username: user.username, email: user.email, clinicId: user.clinicId },
    });
  } catch (err) {
    console.error(err);
    if (err.code === 11000) {
      return res.status(409).json({ message: "Username or email already exists" });
    }
    res.status(500).json({ message: "Server error" });
  }
};

// List users in clinic
exports.listUsers = async (req, res) => {
  try {
    const users = await User.find({ clinicId: req.user.clinicId })
      .populate("roleId", "roleName")
      .select("-passwordHash");
    res.json({ count: users.length, users });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

exports.listClinics = async (req, res) => {
  try {
    const clinics = await Clinic.find().select("clinicName clinicCode");
    res.json({ clinics });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

exports.listClinics = async (req, res) => {
  try {
    const clinics = await Clinic.find().sort({ createdAt: -1 }); // Newest first
    res.json({ clinics });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// 2. Update Clinic Payment Status
exports.updateClinicPayment = async (req, res) => {
  try {
    const { id } = req.params;
    const { isPaid } = req.body;

    const clinic = await Clinic.findByIdAndUpdate(
      id,
      { isPaid },
      { new: true }
    );

    if (!clinic) return res.status(404).json({ message: "Clinic not found" });
    const io = req.app.get("io");
    io.to("super_admin_room").emit("clinic_payment_updated", clinic);

    res.json({ message: "Payment status updated", clinic });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// 3. Get ALL users (Super Admin sees everyone)
exports.listUsers = async (req, res) => {
  try {
    const users = await User.find()
      .populate("clinicId", "clinicName") // Get clinic name instead of just ID
      .populate("roleId", "roleName")     // Get role name
      .select("-passwordHash")
      .sort({ createdAt: -1 }); // Newest first

    res.json({ count: users.length, users });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

exports.getDashboardStats = async (req, res) => {
  try {
    // 1. Card Stats
    const totalClinics = await Clinic.countDocuments();
    const totalUsers = await User.countDocuments();
    const activeSubscriptions = await Clinic.countDocuments({ isPaid: true, isActive: true });

    // 2. Growth Chart (Last 6 Months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const clinicsByMonth = await Clinic.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      { $group: { _id: { $month: "$createdAt" }, count: { $sum: 1 } } }
    ]);

    const usersByMonth = await User.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      { $group: { _id: { $month: "$createdAt" }, count: { $sum: 1 } } }
    ]);

    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const growthData = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const monthIndex = d.getMonth();
      const monthName = monthNames[monthIndex];

      const clinicCount = clinicsByMonth.find(c => c._id === monthIndex + 1)?.count || 0;
      const userCount = usersByMonth.find(u => u._id === monthIndex + 1)?.count || 0;

      growthData.push({ name: monthName, clinics: clinicCount, users: userCount });
    }

    // 3. User Distribution by Role (Pie Chart)
    const usersByRole = await User.aggregate([
      { $lookup: { from: "roles", localField: "roleId", foreignField: "_id", as: "role" } },
      { $unwind: "$role" },
      { $group: { _id: "$role.roleName", count: { $sum: 1 } } }
    ]);

    const roleColors = {
      "Super Admin": "#dc2626",
      "Clinic Admin": "#2563eb",
      "Doctor": "#16a34a",
      "Receptionist": "#f59e0b",
      "Pharmacist": "#8b5cf6",
      "Accountant": "#ec4899"
    };

    const pieData = usersByRole.map(item => ({
      name: item._id,
      value: item.count,
      color: roleColors[item._id] || "#6b7280"
    }));

    res.json({
      totalClinics,
      totalUsers,
      activeSubscriptions,
      growthData,
      pieData
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error fetching dashboard stats" });
  }
};