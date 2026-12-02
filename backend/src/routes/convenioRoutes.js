import { Router } from "express";
import { crearSolicitudConvenio, activarConvenio } from "../controllers/convenioController.js";
import { autenticacionOpcional } from "../middlewares/authMiddleware.js";

const router = Router();

router.post("/", crearSolicitudConvenio);
router.post("/activar", autenticacionOpcional, activarConvenio);

export default router;
