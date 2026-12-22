import { Router } from "express";
import * as c from "../controllers/service.controller.js";
import { verifyToken, verifyRole } from "../middleware/auth.js";

const router = Router();
const provider = [verifyToken, verifyRole("provider")];

router.get("/", c.getServices);
router.get("/mine", provider, c.getMyServices); // must be above /:id
router.get("/:id", c.getService);
router.post("/", provider, c.createService);
router.put("/:id", provider, c.updateService);
router.delete("/:id", provider, c.deleteService);

export default router;