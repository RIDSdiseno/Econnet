import { Router } from "express";
import { crearSolicitudConvenio, activarConvenio } from "../controllers/convenioController.js";
import { protegerRuta } from "../middlewares/authMiddleware.js";

const router = Router();

router.post("/", crearSolicitudConvenio);
router.post("/activar", protegerRuta, activarConvenio);

export default router;
