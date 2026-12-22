import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, select: false }, // empty for Google users
  googleId: String,
  role: { type: String, enum: ["customer", "provider", "admin"], default: "customer" },
  isBlocked: { type: Boolean, default: false },
}, { timestamps: true });

export default mongoose.model("User", userSchema);
