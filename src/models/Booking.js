import mongoose from "mongoose";
const { ObjectId } = mongoose.Schema.Types;

const bookingSchema = new mongoose.Schema({
  customer: { type: ObjectId, ref: "User", required: true },
  provider: { type: ObjectId, ref: "User", required: true },
  service: { type: ObjectId, ref: "Service", required: true },
  date: { type: String, required: true }, // YYYY-MM-DD
  slot: { type: String, enum: ["09:00", "11:00", "14:00", "16:00"], required: true },
  address: { type: String, required: true },
  price: { type: Number, required: true }, // copied from the service on the server
  status: { type: String, enum: ["Pending", "Paid", "Accepted", "Completed", "Cancelled"], default: "Pending" },
}, { timestamps: true });

// No double booking: one active booking per provider, date and slot
bookingSchema.index(
  { provider: 1, date: 1, slot: 1 },
  { unique: true, partialFilterExpression: { status: { $in: ["Pending", "Paid", "Accepted"] } } }
);

export default mongoose.model("Booking", bookingSchema);
