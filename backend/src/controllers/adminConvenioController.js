import prisma from "../config/prisma.js";
import logger, { serializeError } from "../config/logger.js";

// ── Convenios ─────────────────────────────────────────────

export async function listarConvenios(req, res) {
  try {
    const convenios = await prisma.convenio.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        _count: { select: { codigos: true, productos: true } },
        codigos: { orderBy: { createdAt: "desc" } },
      },
    });
    return res.json({ ok: true, convenios });
  } catch (error) {
    logger.error("Error listando convenios", serializeError(error));
    return res.status(500).json({ ok: false, mensaje: "Error interno." });
  }
}

export async function crearConvenio(req, res) {
  const { nombre, tipo, descripcion } = req.body || {};
  if (!nombre?.trim() || !tipo?.trim()) {
    return res.status(400).json({ ok: false, mensaje: "Nombre y tipo son obligatorios." });
  }

  try {
    const convenio = await prisma.convenio.create({
      data: {
        nombre: nombre.trim(),
        tipo: tipo.trim().toUpperCase(),
        descripcion: descripcion?.trim() || null,
        activo: true,
      },
    });
    return res.status(201).json({ ok: true, convenio });
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({ ok: false, mensaje: `Ya existe un convenio con el tipo "${tipo.trim().toUpperCase()}".` });
    }
    logger.error("Error creando convenio", serializeError(error));
    return res.status(500).json({ ok: false, mensaje: "Error interno." });
  }
}

export async function actualizarConvenio(req, res) {
  const id = Number(req.params.id);
  const { nombre, tipo, descripcion, activo } = req.body || {};

  try {
    const convenio = await prisma.convenio.update({
      where: { id },
      data: {
        ...(nombre !== undefined && { nombre: nombre.trim() }),
        ...(tipo !== undefined && { tipo: tipo.trim().toUpperCase() }),
        ...(descripcion !== undefined && { descripcion: descripcion?.trim() || null }),
        ...(activo !== undefined && { activo: Boolean(activo) }),
      },
    });
    return res.json({ ok: true, convenio });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ ok: false, mensaje: "Convenio no encontrado." });
    }
    if (error.code === "P2002") {
      return res.status(409).json({ ok: false, mensaje: "Ya existe un convenio con ese tipo." });
    }
    logger.error("Error actualizando convenio", serializeError(error));
    return res.status(500).json({ ok: false, mensaje: "Error interno." });
  }
}

export async function eliminarConvenio(req, res) {
  const id = Number(req.params.id);
  try {
    await prisma.convenio.delete({ where: { id } });
    return res.json({ ok: true });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ ok: false, mensaje: "Convenio no encontrado." });
    }
    logger.error("Error eliminando convenio", serializeError(error));
    return res.status(500).json({ ok: false, mensaje: "Error interno." });
  }
}

// ── Códigos ───────────────────────────────────────────────

export async function crearCodigo(req, res) {
  const convenioId = Number(req.params.id);
  const { codigo } = req.body || {};

  if (!codigo?.trim()) {
    return res.status(400).json({ ok: false, mensaje: "El código es obligatorio." });
  }

  try {
    const nuevo = await prisma.codigoConvenio.create({
      data: {
        codigo: codigo.trim().toUpperCase(),
        convenioId,
        activo: true,
      },
    });
    return res.status(201).json({ ok: true, codigo: nuevo });
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({ ok: false, mensaje: "Ese código ya existe." });
    }
    if (error.code === "P2003") {
      return res.status(404).json({ ok: false, mensaje: "Convenio no encontrado." });
    }
    logger.error("Error creando código convenio", serializeError(error));
    return res.status(500).json({ ok: false, mensaje: "Error interno." });
  }
}

export async function actualizarCodigo(req, res) {
  const codigoId = Number(req.params.codigoId);
  const { activo } = req.body || {};

  try {
    const updated = await prisma.codigoConvenio.update({
      where: { id: codigoId },
      data: { activo: Boolean(activo) },
    });
    return res.json({ ok: true, codigo: updated });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ ok: false, mensaje: "Código no encontrado." });
    }
    logger.error("Error actualizando código convenio", serializeError(error));
    return res.status(500).json({ ok: false, mensaje: "Error interno." });
  }
}

export async function eliminarCodigo(req, res) {
  const codigoId = Number(req.params.codigoId);
  try {
    await prisma.codigoConvenio.delete({ where: { id: codigoId } });
    return res.json({ ok: true });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ ok: false, mensaje: "Código no encontrado." });
    }
    logger.error("Error eliminando código convenio", serializeError(error));
    return res.status(500).json({ ok: false, mensaje: "Error interno." });
  }
}
