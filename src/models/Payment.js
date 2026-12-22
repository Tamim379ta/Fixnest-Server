import mongoose from "mongoose";
const { ObjectId } = mongoose.Schema.Types;

const paymentSchema = new mongoose.Schema({
  booking: { type: ObjectId, ref: "Booking", required: true },
  customer: { type: ObjectId, ref: "User", required: true },
  amount: { type: Number, required: true },
  tranId: { type: String, required: true, unique: true },
  valId: String, // returned by SSLCommerz
  status: { type: String, enum: ["Initiated", "Valid", "Failed"], default: "Initiated" },
}, { timestamps: true });

export default mongoose.model("Payment", paymentSchema);
