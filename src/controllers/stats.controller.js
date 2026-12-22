import User from "../models/User.js";
import Service from "../models/Service.js";
import Booking from "../models/Booking.js";
import Payment from "../models/Payment.js";

export const getStats = async (req, res) => {
  const { role, _id } = req.user;
  const match = role === "admin" ? {} : { [role]: _id };

  // bookings grouped by status, for the chart
  const byStatus = await Booking.aggregate([
    { $match: match },
    { $group: { _id: "$status", count: { $sum: 1 }, amount: { $sum: "$price" } } },
  ]);
  const stats = { byStatus, totalBookings: byStatus.reduce((sum, s) => sum + s.count, 0) };

  if (role === "provider") {
    stats.totalServices = await Service.countDocuments({ provider: _id, isActive: true });
    stats.earnings = byStatus.find((s) => s._id === "Completed")?.amount || 0;
  }
  if (role === "admin") {
    stats.totalUsers = await User.countDocuments();
    stats.totalServices = await Service.countDocuments({ isActive: true });
    const [paid] = await Payment.aggregate([
      { $match: { status: "Valid" } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]);
    stats.revenue = paid?.total || 0;
  }
  res.json(stats);
};