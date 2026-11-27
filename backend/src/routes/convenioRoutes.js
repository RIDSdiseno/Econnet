import { Router } from "express";
import { crearSolicitudConvenio } from "../controllers/convenioController.js";

const router = Router();

router.post("/", crearSolicitudConvenio);

export default router;
