const mongoose = require("mongoose");
const Medicine = require("../models/Medicine");
const MedicineSale = require("../models/MedicineSale");
const MedicineSaleItem = require("../models/MedicineSaleItem");
const Income = require("../models/Income"); 

// 1. Create Sale (Pharmacy Billing)
exports.createSale = async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const clinicId = req.user.clinicId;
        const { patientId, items, paymentMethod } = req.body;
        // items: [{ medicineId, quantity, unitType, unitPrice, subtotal }]

        let totalAmount = 0;
        const saleItemsToInsert = [];

        // 1. Validate stock and calculate prices
        for (const item of items) {
            const medicine = await Medicine.findOne({ _id: item.medicineId, clinicId }).session(session);

            if (!medicine) throw new Error(`Medicine not found: ${item.medicineId}`);

            // --- Calculate stock to deduct based on unitType ---
            let stockToDeduct = 0;
            let unitPrice = 0;

            if (item.unitType === 'Packet') {
                stockToDeduct = item.quantity * (medicine.packetSize || 1);
                unitPrice = medicine.salePricePerPacket;
            } else {
                // Default to Item
                stockToDeduct = item.quantity;
                unitPrice = medicine.salePricePerItem;
            }

            // Check if enough individual items are in stock
            if (medicine.stock < stockToDeduct) {
                throw new Error(`Insufficient stock for ${medicine.medicineName}. Available: ${medicine.stock} units, Needed: ${stockToDeduct} units`);
            }

            const subtotal = unitPrice * item.quantity;
            totalAmount += subtotal;

            // Deduct stock
            medicine.stock -= stockToDeduct;
            await medicine.save({ session });

            // Save the item with the correct unitType and calculated price
            saleItemsToInsert.push({
                medicineId: medicine._id,
                quantity: item.quantity,
                unitType: item.unitType || 'Item',
                unitPrice: unitPrice,
                subtotal: subtotal,
            });
        }

        // 2. Create the Sale Record
        const sale = await MedicineSale.create([{
            clinicId,
            patientId: patientId || null,
            soldBy: req.user.userId,
            totalAmount,
            paymentMethod: paymentMethod || "Cash",
        }], { session });

        // 3. Create Sale Items
        const itemsWithSaleId = saleItemsToInsert.map(item => ({
            ...item,
            saleId: sale[0]._id
        }));

        await MedicineSaleItem.insertMany(itemsWithSaleId, { session });

        // 4. --- NEW LOGIC: AUTO LOG INCOME FOR MEDICINE SALE ---
        let incomeRecord = null;
        if (totalAmount > 0) {
            const incomeData = await Income.create([{
                clinicId,
                source: "Medicine Sale", // This matches your finance dashboard grouping!
                amount: totalAmount,
                referenceId: sale[0]._id,
                description: `Pharmacy Sale Receipt #${sale[0]._id.toString().slice(-6).toUpperCase()}`,
                createdBy: req.user.userId,
            }], { session });

            incomeRecord = incomeData[0];
        }

        // Commit the transaction
        await session.commitTransaction();
        session.endSession();

        // Real-time: Notify pharmacy, stock, and finance that a sale happened
        const io = req.app.get("io");
        io.to(`clinic_${clinicId}`).emit("medicine_sale_created", sale[0]);

        // Also emit income_added so the dashboard updates instantly
        if (incomeRecord) {
            io.to(`clinic_${clinicId}`).emit("income_added", incomeRecord);
        }

        res.status(201).json({
            message: "Sale completed successfully",
            sale: sale[0],
            items: itemsWithSaleId
        });

    } catch (err) {
        // If anything fails (like insufficient stock), cancel everything
        await session.abortTransaction();
        session.endSession();
        console.error("Sale Error:", err.message);
        res.status(400).json({ message: err.message || "Server error during sale" });
    }
};

// 2. Get Sales History 
exports.getSales = async (req, res) => {
    try {
        const clinicId = req.user.clinicId;

        const sales = await MedicineSale.find({ clinicId })
            .populate("patientId", "fullName patientCode")
            .populate("soldBy", "fullName")
            .sort({ createdAt: -1 })
            .limit(100);

        res.json({ sales });
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
};

// 3. Get Sale Details (Receipt) 
exports.getSaleReceipt = async (req, res) => {
    try {
        const clinicId = req.user.clinicId;

        const sale = await MedicineSale.findOne({ _id: req.params.id, clinicId })
            .populate("patientId", "fullName")
            .populate("soldBy", "fullName")
            .populate("clinicId", "clinicName address phone");

        if (!sale) return res.status(404).json({ message: "Sale not found" });

        const items = await MedicineSaleItem.find({ saleId: sale._id })
            .populate("medicineId", "medicineName");

        res.json({ sale, items });
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
};