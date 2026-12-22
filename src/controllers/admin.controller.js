import { z } from "zod";
import { isValidObjectId } from "mongoose";
import User from "../models/User.js";
import Payment from "../models/Payment.js";

export const getUsers = async (req, res) => {
  const users = await User.find().sort({ createdAt: -1 });
  res.json({ users });
};

const updateSchema = z.object({
  role: z.enum(["customer", "provider", "admin"]).optional(),
  isBlocked: z.boolean().optional(),
});

export const updateUser = async (req, res) => {
  const result = updateSchema.safeParse(req.body);
  if (!result.success) return res.status(400).json({ message: "Invalid data" });

  const { id } = req.params;
  if (!isValidObjectId(id)) return res.status(404).json({ message: "User not found" });
  if (req.user._id.equals(id))
    return res.status(400).json({ message: "You cannot change your own account" });

  const user = await User.findByIdAndUpdate(id, result.data, { new: true });
  if (!user) return res.status(404).json({ message: "User not found" });
  res.json({ user });
};

export const getPayments = async (req, res) => {
  const payments = await Payment.find()
    .populate("customer", "name email")
    .sort({ createdAt: -1 });
  res.json({ payments });
};