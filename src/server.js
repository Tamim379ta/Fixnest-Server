import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import { connectDB } from "./config/db.js";
import authRoutes from "./routes/auth.routes.js";
import serviceRoutes from "./routes/service.routes.js";
import bookingRoutes from "./routes/booking.routes.js";
import paymentRoutes from "./routes/payment.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import { getStats } from "./controllers/stats.controller.js";
import { verifyToken } from "./middleware/auth.js";

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(express.json());
app.use(cookieParser());
app.use(express.urlencoded({ extended: false }));

app.get("/api/health", (req, res) => res.json({ ok: true }));
app.use("/api/auth", authRoutes);
app.use("/api/services", serviceRoutes); 
app.use("/api/bookings", bookingRoutes);         
app.use("/api/payments", paymentRoutes);
app.use("/api/admin", adminRoutes);
app.get("/api/stats", verifyToken, getStats);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: "Something went wrong" });
});

await connectDB();
app.listen(process.env.PORT || 5000, () => console.log("Server running"));
