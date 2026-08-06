const Patient = require("../models/Patient");

async function generatePatientCode(clinicId) {
  const count = await Patient.countDocuments({ clinicId });
  const next = (count + 1).toString().padStart(4, "0");
  return `PT-${next}`;
}

module.exports = generatePatientCode;