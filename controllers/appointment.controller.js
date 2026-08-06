const Appointment = require("../models/Appointment");

// 1. Create Appointment
exports.createAppointment = async (req, res) => {
  try {
    const clinicId = req.user.clinicId;
    const { patientId, doctorId, appointmentDate, appointmentTime, notes } = req.body;

    const appointment = await Appointment.create({
      clinicId,
      patientId,
      doctorId,
      appointmentDate,
      appointmentTime,
      notes,
      status: "Scheduled",
    });

    // Real-time: Notify clinic dashboard of new appointment
    const io = req.app.get("io");
    io.to(`clinic_${clinicId}`).emit("new_appointment_created", appointment);

    res.status(201).json({ message: "Appointment scheduled", appointment });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// 2. Get Today's Appointments
exports.getAppointments = async (req, res) => {
  try {
    const clinicId = req.user.clinicId;
    const { date } = req.query; // e.g. ?date=2026-07-17

    let query = { clinicId };
    if (date) {
      const start = new Date(date);
      start.setHours(0, 0, 0, 0);
      const end = new Date(date);
      end.setHours(23, 59, 59, 999);
      query.appointmentDate = { $gte: start, $lt: end };
    }

    const appointments = await Appointment.find(query)
      .populate("patientId", "fullName patientCode phone")
      .populate("doctorId", "fullName")
      .sort({ appointmentTime: 1 });

    res.json({ appointments });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};