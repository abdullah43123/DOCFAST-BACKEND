# DocFast Backend (API & Real-time Server)

A robust Node.js/Express REST API for the DocFast Clinic Management System. It handles multi-tenant clinic data, authentication, role-based access control (RBAC), and real-time WebSocket events.

## 🚀 Tech Stack
- **Node.js** & **Express**
- **MongoDB** with **Mongoose** ODM
- **JWT** (JSON Web Tokens) for authentication
- **Socket.IO** for real-time communication
- **Bcryptjs** for password hashing
- **Nodemailer** for email verification

## ✨ Key Features
- **Multi-Tenant Architecture:** Strict data isolation between clinics using `clinicId`.
- **Role-Based Access Control (RBAC):** Dynamic permissions for Super Admin, Clinic Admin, Doctor, Pharmacist, Receptionist, and Accountant.
- **Real-Time Events:** Emits socket events for new visits, queue updates, pharmacy sales, and inventory changes.
- **Transactional Operations:** Safe database transactions for pharmacy sales (stock deduction + receipt generation + income logging).
- **Automated Finance Logging:** Consultation fees and pharmacy sales are automatically recorded in the finance dashboard.