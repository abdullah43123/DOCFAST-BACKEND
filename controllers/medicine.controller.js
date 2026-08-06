const Medicine = require("../models/Medicine");

// 1. Add Medicine
exports.createMedicine = async (req, res) => {
    try {
        const clinicId = req.user.clinicId;
        const medicine = await Medicine.create({ ...req.body, clinicId });

        const io = req.app.get("io");
        io.to(`clinic_${clinicId}`).emit("medicine_added", medicine);

        res.status(201).json({ message: "Medicine added successfully", medicine });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
};

// 2. Search Medicines (for billing and inventory)
exports.getMedicines = async (req, res) => {
    try {
        const clinicId = req.user.clinicId;
        const { search } = req.query;

        let query = { clinicId };
        if (search) {
            query.$or = [
                { medicineName: { $regex: search, $options: "i" } },
                { medicineCode: { $regex: search, $options: "i" } },
            ];
        }

        const medicines = await Medicine.find(query).sort({ medicineName: 1 });
        res.json({ count: medicines.length, medicines });
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
};

// 3. Update Stock / Medicine Details
exports.updateMedicine = async (req, res) => {
    try {
        const clinicId = req.user.clinicId;
        const medicine = await Medicine.findOneAndUpdate(
            { _id: req.params.id, clinicId },
            req.body,
            { new: true, runValidators: true }
        );

        if (!medicine) return res.status(404).json({ message: "Medicine not found" });

        const io = req.app.get("io");
        io.to(`clinic_${clinicId}`).emit("medicine_updated", medicine);

        res.json({ message: "Medicine updated", medicine });
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
};

// 2. Search Medicines (for billing and inventory)
exports.getMedicines = async (req, res) => {
    try {
        const clinicId = req.user.clinicId;
        const { search } = req.query;

        let query = { clinicId };

        if (search) {
            query.$or = [
                { medicineName: { $regex: "^" + search, $options: "i" } }, // ^ means starts with
                { medicineCode: { $regex: "^" + search, $options: "i" } },
            ];
        }

        const medicines = await Medicine.find(query).sort({ medicineName: 1 });
        res.json({ count: medicines.length, medicines });
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
};

// 4. Delete Medicine
exports.deleteMedicine = async (req, res) => {
    try {
        const clinicId = req.user.clinicId;
        const medicine = await Medicine.findOneAndDelete({ _id: req.params.id, clinicId });

        if (!medicine) return res.status(404).json({ message: "Medicine not found" });

        const io = req.app.get("io");
        io.to(`clinic_${clinicId}`).emit("medicine_updated", { deleted: true, _id: medicine._id });

        res.json({ message: "Medicine deleted successfully" });
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
};