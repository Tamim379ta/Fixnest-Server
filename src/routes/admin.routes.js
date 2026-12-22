import { Router } from "express";
import { getUsers, updateUser, getPayments } from "../controllers/admin.controller.js";
import { verifyToken, verifyRole } from "../middleware/auth.js";

const router = Router();
router.use(verifyToken, verifyRole("admin"));
router.get("/users", getUsers);
router.patch("/users/:id", updateUser);
router.get("/payments", getPayments);

export default router;