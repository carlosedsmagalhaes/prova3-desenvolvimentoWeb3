import { Router } from "express";
import MesaController from "../controllers/mesa";

const router = Router();
const mesaController = new MesaController();

router.post("/mesas", mesaController.create);
router.get("/mesas", mesaController.list);
router.put("/mesas/:id", mesaController.update);
router.delete("/mesas/:id", mesaController.delete);

export default router;
