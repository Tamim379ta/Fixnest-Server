import { Router } from "express";
import { success, failed } from "../controllers/payment.controller.js";

const router = Router();
router.post("/success", success);
router.post("/fail", failed);
router.post("/cancel", failed);

export default router;