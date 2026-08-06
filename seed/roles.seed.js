require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const connectDB = require("../config/db");
const Role = require("../models/Role");
const User = require("../models/User");

// const systemRoles = [
//   {
//     roleName: "Super Admin",
//     clinicId: null,
//     isSystemRole: true,
//     permissions: ["*"],
//   },
//   {
//     roleName: "Clinic Admin",
//     isSystemRole: true,
//     permissions: [
//       "users.create", "users.update", "users.deactivate",
//       "patients.*", "appointments.*", "visits.*",
//       "medicines.*", "finance.*", "settings.update",
//     ],
//   },
//   {
//     roleName: "Receptionist",
//     isSystemRole: true,
//     permissions: [
//       "patients.create", "patients.view", "patients.update",
//       "appointments.*", "visits.create", "visits.view",
//     ],
//   },
//   {
//     roleName: "Doctor",
//     isSystemRole: true,
//     permissions: [
//       "visits.view", "visits.update",
//       "vitals.view", "diagnoses.create", "diagnoses.update",
//       "prescriptions.create", "prescriptions.update",
//     ],
//   },
//   {
//     roleName: "Pharmacist",
//     isSystemRole: true,
//     permissions: [
//       "medicines.view", "medicines.update.stock",
//       "medicineSales.create", "medicineSales.view",
//       "prescriptions.view",
//     ],
//   },
//   {
//     roleName: "Accountant",
//     isSystemRole: true,
//     permissions: [
//       "income.*", "expenses.*", "finance.reports.view",
//       "medicineSales.view", "visits.view.paymentStatus",
//     ],
//   },
// ];

const systemRoles = [
  {
    roleName: "Super Admin",
    clinicId: null,
    isSystemRole: true,
    permissions: ["*"],
  },
  {
    roleName: "Clinic Admin",
    isSystemRole: true,
    permissions: [
      "users.create", "users.update", "users.deactivate",
      "patients.*", "appointments.*", "visits.*",
      "diagnoses.*", "prescriptions.*",
      "medicines.*", "medicineSales.*",
      "income.*", "expenses.*", "finance.*",
      "settings.update",
    ],
  },
  {
    roleName: "Receptionist",
    isSystemRole: true,
    permissions: [
      "patients.create", "patients.view", "patients.update",
      "appointments.*", "visits.create", "visits.view",
      "prescriptions.create", "prescriptions.update",
      "medicines.view",
      "diagnoses.create", "diagnoses.update",

    ],
  },
  {
    roleName: "Doctor",
    isSystemRole: true,
    permissions: [
      "visits.view", "visits.update",
      "patients.view",
      "medicines.view",
      "diagnoses.create", "diagnoses.update",
      "prescriptions.create", "prescriptions.update",
    ],
  },
  {
    roleName: "Pharmacist",
    isSystemRole: true,
    permissions: [
      "medicines.view", "medicines.manage",
      "medicineSales.create", "medicineSales.view",
      "prescriptions.view",
      "finance.view",
    ],
  },
  {
    roleName: "Accountant",
    isSystemRole: true,
    permissions: [
      "income.*", "expenses.*", "finance.*",
      "medicineSales.view", "visits.view",
    ],
  },
];
async function seed() {
  await connectDB();
  console.log("🌱 Seeding roles...");

  for (const r of systemRoles) {
    await Role.findOneAndUpdate(
      { roleName: r.roleName, isSystemRole: true },
      r,
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    console.log(`   ✔ ${r.roleName}`);
  }

  // Create Super Admin user if not exists
  const existing = await User.findOne({ username: process.env.SUPER_ADMIN_USERNAME });
  if (!existing) {
    const superRole = await Role.findOne({ roleName: "Super Admin", isSystemRole: true });
    await User.create({
      clinicId: null,
      roleId: superRole._id,
      fullName: "Super Admin",
      email: process.env.SUPER_ADMIN_EMAIL,
      username: process.env.SUPER_ADMIN_USERNAME,
      passwordHash: await bcrypt.hash(process.env.SUPER_ADMIN_PASSWORD, 10),
      isActive: true,
    });
    console.log("   ✔ Super Admin user created");
  } else {
    console.log("   ✔ Super Admin user already exists");
  }

  console.log("✅ Seeding complete!");
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
