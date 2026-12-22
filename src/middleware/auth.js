import jwt from "jsonwebtoken";
import User from "../models/User.js";

export const verifyToken = async (req, res, next) => {
  try {
    const { id } = jwt.verify(req.cookies.token, process.env.JWT_SECRET);
    const user = await User.findById(id); // fresh role and block status
    if (!user || user.isBlocked) return res.status(403).json({ message: "Access denied" });
    req.user = user;
    next();
  } catch {
    res.status(401).json({ message: "Please log in" });
  }
};

export const verifyRole = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({ message: "Forbidden" });
