import { Router } from "express";
import ReservaController from "../controllers/reserva";

const router = Router();
const reservaController = new ReservaController();
router.post("/reservas", reservaController.create);
router.get("/reservas", reservaController.list);
router.put("/reservas/:id", reservaController.update);
router.delete("/reservas/:id", reservaController.delete);

export default router;
