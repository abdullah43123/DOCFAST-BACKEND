const Clinic = require("../models/Clinic");

async function generateClinicCode() {
  const count = await Clinic.countDocuments();
  const next = (count + 1).toString().padStart(4, "0");
  return `CLN-${next}`;
}

module.exports = generateClinicCode;