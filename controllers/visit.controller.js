const Visit = require("../models/Visit");
const Appointment = require("../models/Appointment");
const Patient = require("../models/Patient");
const User = require("../models/User");
const Role = require("../models/Role");
const Income = require("../models/Income"); // <--- ADD THIS
const generateDailyToken = require("../utils/generateToken");

// 1. Create Visit
exports.createVisit = async (req, res) => {
    try {
        const clinicId = req.user.clinicId;
        const { patientId, doctorId, appointmentId, consultationFee } = req.body;

        // Generate Token for today
        const tokenNumber = await generateDailyToken(clinicId);

        const visit = await Visit.create({
            clinicId,
            patientId,
            doctorId,
            appointmentId: appointmentId || null,
            tokenNumber,
            consultationFee: consultationFee || 0,
            paymentStatus: consultationFee > 0 ? "Paid" : "Unpaid",
            status: "Waiting",
            registeredBy: req.user.userId, // <--- ADD THIS LINE
        });

        // If created from appointment, update appointment status
        if (appointmentId) {
            await Appointment.findByIdAndUpdate(appointmentId, { status: "Visit Created" });
        }

        // --- NEW LOGIC: Auto-create Income record if fee is paid ---
        if (consultationFee > 0) {
            const income = await Income.create({
                clinicId,
                source: "Consultation", // This matches your finance dashboard grouping!
                amount: consultationFee,
                referenceId: visit._id,
                description: `Consultation fee for Token #${tokenNumber}`,
                createdBy: req.user.userId,
            });

            // Emit real-time update for finance dashboard
            const io = req.app.get("io");
            io.to(`clinic_${clinicId}`).emit("income_added", income);
        }

        // Populate patient & doctor info before sending to frontend
        const fullVisit = await Visit.findById(visit._id)
            .populate("patientId", "fullName patientCode phone gender age")
            .populate("doctorId", "fullName");

        // Real-time: Notify Doctors & Reception of new patient in queue
        const io = req.app.get("io");
        io.to(`clinic_${clinicId}`).emit("new_visit_added", fullVisit);

        res.status(201).json({ message: "Visit created successfully", visit: fullVisit });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
};


// 2. Get Today's Queue (Waiting, In Progress, Completed)
exports.getTodayVisits = async (req, res) => {
    try {
        const clinicId = req.user.clinicId;

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        const visits = await Visit.find({
            clinicId,
            visitDate: { $gte: today, $lt: tomorrow },
        })
            .populate("patientId", "fullName patientCode phone gender age")
            .populate("doctorId", "fullName")
            .sort({ tokenNumber: 1 });

        res.json({ visits });
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
};

// 3. Generate Receipt (Get Visit Details for Printing)
exports.getVisitReceipt = async (req, res) => {
    try {
        const clinicId = req.user.clinicId;
        const visit = await Visit.findOne({ _id: req.params.id, clinicId })
            .populate("patientId", "fullName patientCode phone")
            .populate("doctorId", "fullName")
            .populate("clinicId", "clinicName address phone"); // For receipt header

        if (!visit) return res.status(404).json({ message: "Visit not found" });

        res.json({
            message: "Receipt data generated",
            receipt: {
                clinic: visit.clinicId,
                patient: visit.patientId,
                doctor: visit.doctorId,
                tokenNumber: visit.tokenNumber,
                visitDate: visit.visitDate,
                consultationFee: visit.consultationFee,
                paymentStatus: visit.paymentStatus,
            }
        });
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
};

// 4. Update Visit Status (Doctor calls patient -> In Progress)
exports.updateVisitStatus = async (req, res) => {
    try {
        const clinicId = req.user.clinicId;
        const { status } = req.body; // "Waiting", "In Progress", "Completed"

        const visit = await Visit.findOneAndUpdate(
            { _id: req.params.id, clinicId },
            { status },
            { new: true }
        ).populate("patientId", "fullName patientCode");

        if (!visit) return res.status(404).json({ message: "Visit not found" });

        // Real-time: Notify queue that status changed
        const io = req.app.get("io");
        io.to(`clinic_${clinicId}`).emit("visit_status_updated", visit);

        res.json({ message: "Visit status updated", visit });
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
};


// Get Doctors for Dropdown
exports.getDoctors = async (req, res) => {
    try {
        const clinicId = req.user.clinicId;

        // Find the Doctor role
        const doctorRole = await Role.findOne({
            roleName: "Doctor",
            isSystemRole: true
        });

        if (!doctorRole) {
            return res.status(404).json({ message: "Doctor role not found" });
        }

        // Find all active doctors in this clinic
        const doctors = await User.find({
            clinicId,
            roleId: doctorRole._id,
            isActive: true
        }).select("fullName");

        res.json({ doctors });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
};

// 2. Get Visits (with Filters, Search, and Stats)
exports.getVisits = async (req, res) => {
    try {
        const clinicId = req.user.clinicId;
        const { startDate, endDate, search } = req.query;

        let query = { clinicId };

        // --- NEW LOGIC: If Doctor, only show THEIR patients ---
        if (req.user.role === "Doctor") {
            query.doctorId = req.user.userId;
        }

        // Date Filtering
        if (startDate && endDate) {
            query.visitDate = {
                $gte: new Date(startDate),
                $lte: new Date(new Date(endDate).setHours(23, 59, 59, 999))
            };
        } else {
            // Default to Today if no dates provided
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const tomorrow = new Date(today);
            tomorrow.setDate(tomorrow.getDate() + 1);
            query.visitDate = { $gte: today, $lt: tomorrow };
        }

        // Fetch visits
        let visits = await Visit.find(query)
            .populate("patientId", "fullName patientCode phone gender age")
            .populate("doctorId", "fullName")
            .populate({
                path: "registeredBy",
                select: "fullName",
                populate: { path: "roleId", select: "roleName" }
            })
            .sort({ tokenNumber: 1 });

        // Search Filtering (done in JS to allow searching by populated patient name)
        if (search) {
            const q = search.toLowerCase();
            visits = visits.filter(v =>
                v.patientId?.fullName?.toLowerCase().includes(q) ||
                v.patientId?.patientCode?.toLowerCase().includes(q) ||
                v.tokenNumber?.toString() === q
            );
        }

        // Calculate Stats for Cards
        const stats = {
            totalVisits: visits.length,
            totalRevenue: visits.reduce((acc, v) => acc + (v.consultationFee || 0), 0),
            completedVisits: visits.filter(v => v.status === "Completed").length,
            waitingVisits: visits.filter(v => v.status === "Waiting").length
        };

        res.json({ visits, stats });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
};

// 5. DELETE VISIT
exports.deleteVisit = async (req, res) => {
    try {
        const clinicId = req.user.clinicId;
        const visit = await Visit.findOneAndDelete({ _id: req.params.id, clinicId });

        if (!visit) return res.status(404).json({ message: "Visit not found" });

        const io = req.app.get("io");
        io.to(`clinic_${clinicId}`).emit("visit_status_updated", { deleted: true, _id: visit._id });

        res.json({ message: "Visit deleted successfully" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
};