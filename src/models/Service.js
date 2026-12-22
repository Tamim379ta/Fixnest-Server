import mongoose from "mongoose";

const serviceSchema = new mongoose.Schema({
  provider: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, required: true },
  category: { type: String, enum: ["cleaning", "plumbing", "electrical", "ac-repair"], required: true },
  price: { type: Number, required: true, min: 10 },
  area: { type: String, required: true },
  image: String,
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

export default mongoose.model("Service", serviceSchema);
