const mongoose = require("mongoose");
const Income = require("../models/Income");
const Expense = require("../models/Expense");

// 1. ADD INCOME (e.g., other income, or auto-logged by system)
exports.addIncome = async (req, res) => {
    try {
        const clinicId = req.user.clinicId;
        const { source, amount, description } = req.body;

        const income = await Income.create({
            clinicId,
            source,
            amount,
            description,
            createdBy: req.user.userId,
        });

        const io = req.app.get("io");
        io.to(`clinic_${clinicId}`).emit("income_added", income);

        res.status(201).json({ message: "Income recorded", income });
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
};

// 2. ADD EXPENSE
exports.addExpense = async (req, res) => {
    try {
        const clinicId = req.user.clinicId;
        const { department, category, amount, description, expenseDate } = req.body;

        const expense = await Expense.create({
            clinicId,
            department,
            category,
            amount,
            description,
            expenseDate: expenseDate || Date.now(),
            createdBy: req.user.userId,
        });

        const io = req.app.get("io");
        io.to(`clinic_${clinicId}`).emit("expense_added", expense);

        res.status(201).json({ message: "Expense recorded", expense });
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
};

// 3. GET FINANCE DASHBOARD
exports.getDashboard = async (req, res) => {
    try {
        const clinicId = req.user.clinicId;
        const { startDate, endDate } = req.query;

        // Default to current month if no dates provided
        const start = startDate ? new Date(startDate) : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
        const end = endDate ? new Date(endDate) : new Date();

        // --- AGGREGATIONS ---

        // 1. Total Income by Source (Consultation vs Medicine Sale)
        const incomeAgg = await Income.aggregate([
            { $match: { clinicId: clinicId, createdAt: { $gte: start, $lte: end } } },
            { $group: { _id: "$source", total: { $sum: "$amount" } } }
        ]);

        // 2. Total Expenses by Department (Clinic vs Pharmacy)
        const expenseAgg = await Expense.aggregate([
            { $match: { clinicId: clinicId, createdAt: { $gte: start, $lte: end } } },
            { $group: { _id: "$department", total: { $sum: "$amount" } } }
        ]);

        // Format aggregation results into readable objects
        const incomeBySource = incomeAgg.reduce((acc, curr) => {
            acc[curr._id] = curr.total;
            return acc;
        }, {});

        const expensesByDept = expenseAgg.reduce((acc, curr) => {
            acc[curr._id] = curr.total;
            return acc;
        }, {});

        // Calculate Net Profit
        const totalIncome = Object.values(incomeBySource).reduce((a, b) => a + b, 0);
        const totalExpenses = Object.values(expensesByDept).reduce((a, b) => a + b, 0);

        res.json({
            period: { start, end },
            totalIncome,
            totalExpenses,
            netProfit: totalIncome - totalExpenses,
            breakdown: {
                clinicIncome: incomeBySource["Consultation"] || 0,
                pharmacyIncome: incomeBySource["Medicine Sale"] || 0,
                otherIncome: incomeBySource["Other"] || 0,
                clinicExpenses: expensesByDept["Clinic"] || 0,
                pharmacyExpenses: expensesByDept["Pharmacy"] || 0,
                generalExpenses: expensesByDept["General"] || 0,
            }
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error generating dashboard" });
    }
};

// 4. GET TRANSACTION LISTS (For Tables)
exports.getTransactions = async (req, res) => {
    try {
        const clinicId = req.user.clinicId;
        const { type } = req.query; // 'income' or 'expense'

        let data;
        if (type === 'income') {
            data = await Income.find({ clinicId }).sort({ createdAt: -1 }).limit(100).populate('createdBy', 'fullName');
        } else {
            data = await Expense.find({ clinicId }).sort({ createdAt: -1 }).limit(100).populate('createdBy', 'fullName');
        }

        res.json({ transactions: data });
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
};

// 3. GET FINANCE DASHBOARD
exports.getDashboard = async (req, res) => {
    try {
        // CAST TO ObjectId - This fixes the $match in aggregation!
        const clinicId = new mongoose.Types.ObjectId(req.user.clinicId);

        const { startDate, endDate } = req.query;

        // Default to current month if no dates provided
        const start = startDate ? new Date(startDate) : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
        const end = endDate ? new Date(endDate) : new Date();

        // --- AGGREGATIONS ---

        // 1. Total Income by Source (Consultation vs Medicine Sale)
        const incomeAgg = await Income.aggregate([
            { $match: { clinicId: clinicId, createdAt: { $gte: start, $lte: end } } },
            { $group: { _id: "$source", total: { $sum: "$amount" } } }
        ]);

        // 2. Total Expenses by Department (Clinic vs Pharmacy)
        const expenseAgg = await Expense.aggregate([
            { $match: { clinicId: clinicId, createdAt: { $gte: start, $lte: end } } },
            { $group: { _id: "$department", total: { $sum: "$amount" } } }
        ]);

        // Format aggregation results into readable objects
        const incomeBySource = incomeAgg.reduce((acc, curr) => {
            acc[curr._id] = curr.total;
            return acc;
        }, {});

        const expensesByDept = expenseAgg.reduce((acc, curr) => {
            acc[curr._id] = curr.total;
            return acc;
        }, {});

        // Calculate Net Profit
        const totalIncome = Object.values(incomeBySource).reduce((a, b) => a + b, 0);
        const totalExpenses = Object.values(expensesByDept).reduce((a, b) => a + b, 0);

        res.json({
            period: { start, end },
            totalIncome,
            totalExpenses,
            netProfit: totalIncome - totalExpenses,
            breakdown: {
                clinicIncome: incomeBySource["Consultation"] || 0,
                pharmacyIncome: incomeBySource["Medicine Sale"] || 0,
                otherIncome: incomeBySource["Other"] || 0,
                clinicExpenses: expensesByDept["Clinic"] || 0,
                pharmacyExpenses: expensesByDept["Pharmacy"] || 0,
                generalExpenses: expensesByDept["General"] || 0,
            }
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error generating dashboard" });
    }
};

// 4. GET TRANSACTION LISTS (For Tables)
exports.getTransactions = async (req, res) => {
    try {
        const clinicId = req.user.clinicId;
        const { type } = req.query; // 'income' or 'expense'

        let data;
        if (type === 'income') {
            data = await Income.find({ clinicId }).sort({ createdAt: -1 }).limit(100).populate('createdBy', 'fullName');
        } else {
            data = await Expense.find({ clinicId }).sort({ createdAt: -1 }).limit(100).populate('createdBy', 'fullName');
        }

        res.json({ transactions: data });
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
}