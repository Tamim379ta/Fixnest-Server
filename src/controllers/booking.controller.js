import { z } from "zod";
import { isValidObjectId } from "mongoose";
import Booking from "../models/Booking.js";
import Service from "../models/Service.js";
import Payment from "../models/Payment.js";
import { initPayment } from "../utils/sslcommerz.js";

const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });

const bookingSchema = z.object({
  serviceId: z.string().refine(isValidObjectId, "Invalid service"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((d) => d > today(), "Pick a future date"),
  slot: z.enum(["09:00", "11:00", "14:00", "16:00"]),
  address: z.string().trim().min(5),
});

const slotTaken = (err, res) => {
  if (err.code !== 11000) throw err;
  res.status(409).json({ message: "This slot is already booked" });
};

export const createBooking = async (req, res) => {
  const result = bookingSchema.safeParse(req.body);
  if (!result.success) return res.status(400).json({ message: result.error.issues[0].message });
  const { serviceId, ...data } = result.data;

  const service = await Service.findOne({ _id: serviceId, isActive: true });
  if (!service) return res.status(404).json({ message: "Service not found" });

  // free the slot if someone left it unpaid for 30 minutes
  await Booking.updateMany(
    { provider: service.provider, date: data.date, slot: data.slot, status: "Pending",
      updatedAt: { $lt: new Date(Date.now() - 30 * 60 * 1000) } },
    { status: "Cancelled" }
  );

  try {
    const booking = await Booking.create({
      ...data, service: service._id, provider: service.provider,
      customer: req.user._id, price: service.price, // never trust a price from the client
    });
    res.status(201).json({ booking });
  } catch (err) {
    slotTaken(err, res);
  }
};

// customers see their own, providers see theirs
export const getBookings = async (req, res) => {
  const bookings = await Booking.find({ [req.user.role]: req.user._id })
    .populate("service", "title")
    .populate("customer provider", "name email")
    .sort({ createdAt: -1 })
    .lean();
  const paid = await Payment.find({ booking: { $in: bookings.map((b) => b._id) }, status: "Valid" }).distinct("booking");
  const paidIds = new Set(paid.map(String));
  res.json({ bookings: bookings.map((b) => ({ ...b, paid: paidIds.has(String(b._id)) })) });
};

export const reschedule = async (req, res) => {
  const result = bookingSchema.omit({ serviceId: true }).safeParse(req.body);
  if (!result.success) return res.status(400).json({ message: result.error.issues[0].message });
  if (!isValidObjectId(req.params.id)) return res.status(404).json({ message: "Not found" });

  try {
    const booking = await Booking.findOneAndUpdate(
      { _id: req.params.id, customer: req.user._id, status: { $in: ["Pending", "Paid"] } },
      result.data, { new: true }
    );
    if (!booking) return res.status(404).json({ message: "Booking cannot be changed" });
    res.json({ booking });
  } catch (err) {
    slotTaken(err, res);
  }
};

// who can move a booking, and from which status
const rules = {
  customer: { Cancelled: ["Pending", "Paid"] },
  provider: { Accepted: ["Paid"], Completed: ["Accepted"], Cancelled: ["Paid"] },
};

export const updateStatus = async (req, res) => {
  const { role, _id } = req.user;
  const status = String(req.body?.status);
  const from = rules[role][status];
  if (!from || !isValidObjectId(req.params.id))
    return res.status(400).json({ message: "Action not allowed" });

  const booking = await Booking.findOneAndUpdate(
    { _id: req.params.id, [role]: _id, status: { $in: from } },
    { status }, { new: true }
  );
  if (!booking) return res.status(400).json({ message: "Action not allowed" });
  res.json({ booking });
};

export const payBooking = async (req, res) => {
  const phone = z.string().regex(/^01\d{9}$/).safeParse(req.body?.phone);
  if (!phone.success) return res.status(400).json({ message: "Enter a valid phone number" });

  const booking = isValidObjectId(req.params.id)
    && (await Booking.findOne({ _id: req.params.id, customer: req.user._id, status: "Pending" }));
  if (!booking) return res.status(404).json({ message: "No pending booking found" });

  const tranId = `FN-${booking._id}-${Date.now()}`;
  await Payment.create({ booking: booking._id, customer: req.user._id, amount: booking.price, tranId });

  const callback = `${process.env.SERVER_URL}/api/payments`;
  const data = await initPayment({
    total_amount: booking.price, currency: "BDT", tran_id: tranId,
    success_url: `${callback}/success`, fail_url: `${callback}/fail`, cancel_url: `${callback}/cancel`,
    cus_name: req.user.name, cus_email: req.user.email, cus_phone: phone.data,
    cus_add1: booking.address, cus_city: "Dhaka", cus_country: "Bangladesh",
    shipping_method: "NO", product_name: "Home service",
    product_category: "Service", product_profile: "general",
  });

  if (data.status !== "SUCCESS") return res.status(502).json({ message: "Could not start payment" });
  res.json({ url: data.GatewayPageURL });
};