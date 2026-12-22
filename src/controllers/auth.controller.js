import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { OAuth2Client } from "google-auth-library";
import User from "../models/User.js";

const googleClient = new OAuth2Client();

const registerSchema = z.object({
  name: z.string().trim().min(2),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(6).max(72),
  role: z.enum(["customer", "provider"]).default("customer"),
});
const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

// Puts the JWT in an httpOnly cookie and returns safe user data
const sendToken = (res, user, status = 200) => {
  if (user.isBlocked) return res.status(403).json({ message: "Your account is blocked" });
  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "7d" });
  res.cookie("token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  const { _id, name, email, role } = user;
  res.status(status).json({ user: { _id, name, email, role } });
};

export const register = async (req, res) => {
  const result = registerSchema.safeParse(req.body);
  if (!result.success) return res.status(400).json({ message: result.error.issues[0].message });

  if (await User.exists({ email: result.data.email }))
    return res.status(409).json({ message: "Email already registered" });

  const password = await bcrypt.hash(result.data.password, 10);
  const user = await User.create({ ...result.data, password });
  sendToken(res, user, 201);
};

export const login = async (req, res) => {
  const result = loginSchema.safeParse(req.body);
  if (!result.success) return res.status(400).json({ message: "Enter a valid email and password" });

  const user = await User.findOne({ email: result.data.email }).select("+password");
  const match = user?.password && (await bcrypt.compare(result.data.password, user.password));
  if (!match) return res.status(401).json({ message: "Wrong email or password" });
  sendToken(res, user);
};

export const googleLogin = async (req, res) => {
  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: req.body?.credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    payload = ticket.getPayload();
  } catch {
    return res.status(401).json({ message: "Google login failed" });
  }
  if (!payload.email_verified) return res.status(401).json({ message: "Email not verified" });

  const { sub, email, name } = payload;
  let user = await User.findOne({ email: email.toLowerCase() });
  if (!user) user = await User.create({ name, email, googleId: sub });
  else if (!user.googleId) {
    // Email was never verified at signup, so drop that password when Google proves ownership
    user.googleId = sub;
    user.password = undefined;
    await user.save();
  }
  sendToken(res, user);
};

export const logout = (req, res) => res.clearCookie("token").json({ message: "Logged out" });

export const me = (req, res) => {
  const { _id, name, email, role } = req.user;
  res.json({ user: { _id, name, email, role } });
};
