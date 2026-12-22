import { Router } from "express";
import * as c from "../controllers/booking.controller.js";
import { verifyToken, verifyRole } from "../middleware/auth.js";

const router = Router();
router.use(verifyToken);
router.get("/", verifyRole("customer", "provider"), c.getBookings);
router.post("/", verifyRole("customer"), c.createBooking);
router.put("/:id", verifyRole("customer"), c.reschedule);
router.patch("/:id/status", verifyRole("customer", "provider"), c.updateStatus);
router.post("/:id/pay", verifyRole("customer"), c.payBooking);

export default router;