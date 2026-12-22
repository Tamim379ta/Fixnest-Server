import { z } from "zod";
import { isValidObjectId } from "mongoose";
import Service from "../models/Service.js";

const serviceSchema = z.object({
  title: z.string().trim().min(3),
  description: z.string().trim().min(10),
  category: z.enum(["cleaning", "plumbing", "electrical", "ac-repair"]),
  price: z.number().min(10),
  area: z.string().trim().min(2),
  image: z.string().url().optional(),
});

const sortOptions = {
  newest: { createdAt: -1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
};

// stops search text from being read as a regex pattern
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const getServices = async (req, res) => {
  const { search, category, sort = "newest" } = req.query;
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = 9;

  const filter = { isActive: true };
  if (search) filter.title = { $regex: escapeRegex(String(search)), $options: "i" };
  if (category) filter.category = String(category);

  const [services, total] = await Promise.all([
    Service.find(filter)
      .populate("provider", "name")
      .sort(sortOptions[sort] || sortOptions.newest)
      .skip((page - 1) * limit)
      .limit(limit),
    Service.countDocuments(filter),
  ]);

  res.json({ services, total, page, totalPages: Math.ceil(total / limit) });
};

export const getMyServices = async (req, res) => {
  const services = await Service.find({ provider: req.user._id, isActive: true }).sort({ createdAt: -1 });
  res.json({ services });
};

export const getService = async (req, res) => {
  const { id } = req.params;
  const service = isValidObjectId(id)
    && (await Service.findOne({ _id: id, isActive: true }).populate("provider", "name"));
  if (!service) return res.status(404).json({ message: "Service not found" });
  res.json({ service });
};

export const createService = async (req, res) => {
  const result = serviceSchema.safeParse(req.body);
  if (!result.success) return res.status(400).json({ message: result.error.issues[0].message });

  const service = await Service.create({ ...result.data, provider: req.user._id });
  res.status(201).json({ service });
};

// ownership check: the filter only matches the logged-in provider's service
const updateOwn = async (req, res, changes) => {
  const { id } = req.params;
  const service = isValidObjectId(id)
    && (await Service.findOneAndUpdate(
      { _id: id, provider: req.user._id, isActive: true },
      changes,
      { new: true }
    ));
  if (!service) return res.status(404).json({ message: "Service not found" });
  res.json({ service });
};

export const updateService = async (req, res) => {
  const result = serviceSchema.partial().safeParse(req.body);
  if (!result.success) return res.status(400).json({ message: result.error.issues[0].message });
  await updateOwn(req, res, result.data);
};

export const deleteService = async (req, res) => updateOwn(req, res, { isActive: false });