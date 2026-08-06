// require("dotenv").config();
// const express = require("express");
// const cors = require("cors");
// const helmet = require("helmet");
// const morgan = require("morgan");
// const connectDB = require("./config/db");

// // Connect to MongoDB
// connectDB();

// const app = express();

// // Security & parsing middleware
// app.use(express.json());
// app.use(helmet());
// app.use(cors());
// app.use(express.urlencoded({ extended: true }));
// if (process.env.NODE_ENV === "development") {
//   app.use(morgan("dev"));
// }

// app.use((req, res, next) => {
//   console.log(req.method, req.url);
//   next();
// });
// // Health checkx`
// app.get("/health", (req, res) => res.json({ status: "ok", service: "DocEase API" }));

// // Routes
// app.use("/api/auth", require("./routes/auth.routes"));
// app.use("/api/superadmin", require("./routes/superadmin.routes"));

// // 404
// app.use((req, res) => {
//   res.status(404).json({ message: "Route not found" });
// });

// // Error handler
// app.use((err, req, res, next) => {
//   console.error(err);
//   res.status(500).json({ message: "Internal server error" });
// });

// const PORT = process.env.PORT || 8080;
// app.listen(PORT, () => {
//   console.log(`🚀 DocEase API running on http://localhost:${PORT}`);
// });
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const http = require("http");
const { Server } = require("socket.io");
const connectDB = require("./config/db");
const jwt = require("jsonwebtoken");

// Connect to MongoDB
connectDB();

const app = express();
const server = http.createServer(app); // Create HTTP server for Socket.io

// Initialize Socket.io
const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173", // Your Vite React frontend URL
    methods: ["GET", "POST", "PUT", "DELETE"]
  }
});

// Socket.io Middleware to authenticate users via JWT
io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) {
    return next(new Error("Authentication error: No token provided"));
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.user = decoded; // Attach user payload to socket
    
    // Join a room specific to this user's clinic
    if (socket.user.clinicId) {
      socket.join(`clinic_${socket.user.clinicId}`);
    }
    // Super Admin joins a global room
    if (socket.user.role === "Super Admin") {
      socket.join("super_admin_room");
    }
    
    next();
  } catch (err) {
    return next(new Error("Authentication error: Invalid token"));
  }
});

// Handle Socket Connections
io.on("connection", (socket) => {
  console.log(`🟢 Socket Connected: ${socket.user.role} (User ID: ${socket.user.userId})`);

  socket.on("disconnect", () => {
    console.log(`🔴 Socket Disconnected: ${socket.user.userId}`);
  });
});

// Make io accessible in our controllers via req.app.get('io')
app.set("io", io);

// Security & parsing middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}

// Health check
app.get("/health", (req, res) => res.json({ status: "ok", service: "DocFast API" }));
app.get("/", (req, res) => res.json({ status: "ok", service: "DocFast API" }));

// Routes
app.use("/api/auth", require("./routes/auth.routes"));
app.use("/api/superadmin", require("./routes/superadmin.routes"));
app.use("/api/patients", require("./routes/patient.routes"));
app.use("/api/appointments", require("./routes/appointment.routes"));
app.use("/api/visits", require("./routes/visit.routes"));
app.use("/api/doctor", require("./routes/doctor.routes"));
app.use("/api/medicines", require("./routes/medicine.routes"));
app.use("/api/medicine-sales", require("./routes/medicineSale.routes"));
app.use("/api/finance", require("./routes/finance.routes"));
// 404 & Error handlers
app.use((req, res) => res.status(404).json({ message: "Route not found" }));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: "Internal server error" });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => { // Use server.listen instead of app.listen
  console.log(`🚀 DocFast API running on http://localhost:${PORT}`);
});