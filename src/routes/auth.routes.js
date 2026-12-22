import { Router } from "express";
import { register, login, googleLogin, logout, me } from "../controllers/auth.controller.js";
import { verifyToken } from "../middleware/auth.js";

const router = Router();
router.post("/register", register);
router.post("/login", login);
router.post("/google", googleLogin);
router.post("/logout", logout);
router.get("/me", verifyToken, me);

export default router;
