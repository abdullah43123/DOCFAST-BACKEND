const Visit = require("../models/Visit");

async function generateDailyToken(clinicId) {
  const today = new Date();
  today.setHours(0, 0, 0, 0); // Set to midnight

  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  // Count visits from today to generate sequential token
  const count = await Visit.countDocuments({
    clinicId,
    visitDate: { $gte: today, $lt: tomorrow },
  });

  return count + 1; // Token 1, 2, 3...
}

module.exports = generateDailyToken;