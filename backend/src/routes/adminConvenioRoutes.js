import { Router } from "express";
import {
  listarConvenios,
  crearConvenio,
  actualizarConvenio,
  eliminarConvenio,
  crearCodigo,
  actualizarCodigo,
  eliminarCodigo,
} from "../controllers/adminConvenioController.js";
import { protegerRuta } from "../middlewares/authMiddleware.js";
import { soloAdmin } from "../middlewares/adminMiddleware.js";

const router = Router();
router.use(protegerRuta, soloAdmin);

router.get("/", listarConvenios);
router.post("/", crearConvenio);
router.put("/:id", actualizarConvenio);
router.delete("/:id", eliminarConvenio);

router.post("/:id/codigos", crearCodigo);
router.put("/:id/codigos/:codigoId", actualizarCodigo);
router.delete("/:id/codigos/:codigoId", eliminarCodigo);

export default router;
