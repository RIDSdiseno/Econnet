import logger, { serializeError } from "../config/logger.js";
import prisma from "../config/prisma.js";

function escaparHtml(v = "") {
  return String(v)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

async function obtenerTokenGraph() {
  const tenantId =
    process.env.GRAPH_TENANT_ID || process.env.MICROSOFT_TENANT_ID;
  const clientId = process.env.GRAPH_CLIENT_ID;
  const clientSecret = process.env.GRAPH_CLIENT_SECRET;

  if (!tenantId || !clientId || !clientSecret) {
    throw new Error(
      "Faltan variables GRAPH_TENANT_ID, GRAPH_CLIENT_ID o GRAPH_CLIENT_SECRET"
    );
  }

  const res = await fetch(
    `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: clientId,
        client_secret: clientSecret,
        scope: "https://graph.microsoft.com/.default",
      }),
    }
  );

  const data = await res.json();
  if (!data.access_token) {
    throw new Error(`Error obteniendo token Graph: ${JSON.stringify(data)}`);
  }
  return data.access_token;
}

async function enviarCorreoGraph({ to, subject, html }) {
  const from = process.env.EMAIL_FROM;
  if (!from) throw new Error("Falta EMAIL_FROM en variables de entorno");

  const token = await obtenerTokenGraph();
  const toList = Array.isArray(to) ? to : [to];

  const message = {
    subject,
    body: { contentType: "HTML", content: html },
    toRecipients: toList.map((a) => ({ emailAddress: { address: a } })),
  };

  const res = await fetch(
    `https://graph.microsoft.com/v1.0/users/${encodeURIComponent(from)}/sendMail`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ message, saveToSentItems: false }),
    }
  );

  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`Graph sendMail error ${res.status}: ${errBody}`);
  }
}

function construirHtmlInterno(datos) {
  const {
    modelo, cantidad, accesorios,
    nombreApoderado, rutApoderado, telefonoApoderado, emailApoderado,
    colegio, cantidadAlumnos, formaPago, observaciones,
  } = datos;

  const accesoriosTexto =
    Array.isArray(accesorios) && accesorios.length
      ? escaparHtml(accesorios.join(", "))
      : "Ninguno";

  const fecha = new Date().toLocaleString("es-CL", {
    timeZone: "America/Santiago",
    dateStyle: "long",
    timeStyle: "short",
  });

  return `<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"><title>Solicitud de convenio SEK</title></head>
<body style="margin:0;padding:0;background:#f3f4f6;font-family:Arial,sans-serif;color:#111827">
  <div style="max-width:620px;margin:30px auto;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #e5e7eb">
    <div style="background:#111827;padding:20px 24px">
      <p style="margin:0;color:#fff;font-size:1.05rem;font-weight:700">Econnet · Convenio iPad</p>
      <p style="margin:4px 0 0;color:#9ca3af;font-size:.85rem">Colegio SEK Chile · Nueva solicitud</p>
    </div>
    <div style="padding:24px">

      <h2 style="font-size:.8rem;text-transform:uppercase;letter-spacing:.06em;color:#6b7280;margin:0 0 10px">Equipo</h2>
      <table style="width:100%;border-collapse:collapse;margin-bottom:20px;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden">
        <tr><td style="padding:9px 14px;border-bottom:1px solid #e5e7eb;color:#6b7280;width:38%">Modelo</td><td style="padding:9px 14px;border-bottom:1px solid #e5e7eb;font-weight:600">${escaparHtml(modelo)}</td></tr>
        <tr><td style="padding:9px 14px;border-bottom:1px solid #e5e7eb;color:#6b7280">Cantidad</td><td style="padding:9px 14px;border-bottom:1px solid #e5e7eb">${Number(cantidad)}</td></tr>
        <tr><td style="padding:9px 14px;color:#6b7280">Accesorios</td><td style="padding:9px 14px">${accesoriosTexto}</td></tr>
      </table>

      <h2 style="font-size:.8rem;text-transform:uppercase;letter-spacing:.06em;color:#6b7280;margin:0 0 10px">Apoderado</h2>
      <table style="width:100%;border-collapse:collapse;margin-bottom:20px;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden">
        <tr><td style="padding:9px 14px;border-bottom:1px solid #e5e7eb;color:#6b7280;width:38%">Nombre</td><td style="padding:9px 14px;border-bottom:1px solid #e5e7eb">${escaparHtml(nombreApoderado)}</td></tr>
        <tr><td style="padding:9px 14px;border-bottom:1px solid #e5e7eb;color:#6b7280">RUT</td><td style="padding:9px 14px;border-bottom:1px solid #e5e7eb">${escaparHtml(rutApoderado)}</td></tr>
        <tr><td style="padding:9px 14px;border-bottom:1px solid #e5e7eb;color:#6b7280">Teléfono</td><td style="padding:9px 14px;border-bottom:1px solid #e5e7eb">${escaparHtml(telefonoApoderado)}</td></tr>
        <tr><td style="padding:9px 14px;color:#6b7280">Correo</td><td style="padding:9px 14px"><a href="mailto:${escaparHtml(emailApoderado)}" style="color:#111827">${escaparHtml(emailApoderado)}</a></td></tr>
      </table>

      <h2 style="font-size:.8rem;text-transform:uppercase;letter-spacing:.06em;color:#6b7280;margin:0 0 10px">Alumnos</h2>
      <table style="width:100%;border-collapse:collapse;margin-bottom:20px;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden">
        <tr><td style="padding:9px 14px;border-bottom:1px solid #e5e7eb;color:#6b7280;width:38%">Colegio</td><td style="padding:9px 14px;border-bottom:1px solid #e5e7eb">${escaparHtml(colegio)}</td></tr>
        <tr><td style="padding:9px 14px;color:#6b7280">Cantidad de alumnos</td><td style="padding:9px 14px;font-weight:600">${cantidadAlumnos}</td></tr>
      </table>

      <h2 style="font-size:.8rem;text-transform:uppercase;letter-spacing:.06em;color:#6b7280;margin:0 0 10px">Pago</h2>
      <table style="width:100%;border-collapse:collapse;margin-bottom:${observaciones ? "20px" : "0"};border:1px solid #e5e7eb;border-radius:8px;overflow:hidden">
        <tr><td style="padding:9px 14px;color:#6b7280;width:38%">Forma de pago</td><td style="padding:9px 14px">${escaparHtml(formaPago)}</td></tr>
      </table>
      ${observaciones ? `<p style="margin:0;background:#f9fafb;border-radius:8px;padding:12px 14px;font-size:.9rem;color:#374151">${escaparHtml(observaciones)}</p>` : ""}

    </div>
    <div style="background:#f9fafb;padding:14px 24px;font-size:.8rem;color:#9ca3af;border-top:1px solid #e5e7eb">
      Solicitud recibida el ${fecha} · econnet.cl/convenio
    </div>
  </div>
</body>
</html>`;
}

function construirHtmlConfirmacion(datos) {
  const {
    modelo, cantidad, accesorios, cantidadAlumnos, colegio,
    nombreApoderado, emailApoderado, formaPago,
  } = datos;

  const primerNombre = escaparHtml(
    (nombreApoderado || "").split(" ")[0] || nombreApoderado
  );
  const accesoriosTexto =
    Array.isArray(accesorios) && accesorios.length
      ? accesorios.join(", ")
      : null;

  return `<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"><title>Recibimos tu solicitud · Econnet</title></head>
<body style="margin:0;padding:0;background:#f3f4f6;font-family:Arial,sans-serif;color:#111827">
  <div style="max-width:580px;margin:30px auto;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #e5e7eb">
    <div style="background:#111827;padding:20px 24px">
      <p style="margin:0;color:#fff;font-size:1.05rem;font-weight:700">Econnet</p>
      <p style="margin:4px 0 0;color:#9ca3af;font-size:.85rem">Convenio iPad · Colegio SEK Chile</p>
    </div>
    <div style="padding:28px 24px">
      <h1 style="font-size:1.25rem;margin:0 0 12px">¡Hola, ${primerNombre}!</h1>
      <p style="margin:0 0 14px;color:#374151;line-height:1.6">Recibimos tu solicitud de convenio. Te escribiremos pronto a <strong>${escaparHtml(emailApoderado)}</strong> para confirmar el precio, los datos de pago y coordinar la entrega.</p>
      <p style="margin:0 0 20px;color:#374151;line-height:1.6">Si tienes dudas, responde este correo o escríbenos a <a href="mailto:soporte@rids.cl" style="color:#111827;font-weight:600">soporte@rids.cl</a>.</p>
      <div style="background:#f9fafb;border-radius:10px;padding:16px 18px;font-size:.9rem;color:#374151;border:1px solid #e5e7eb">
        <p style="margin:0 0 8px"><strong>Equipo:</strong> ${escaparHtml(modelo)} × ${Number(cantidad)}</p>
        ${accesoriosTexto ? `<p style="margin:0 0 8px"><strong>Accesorios:</strong> ${escaparHtml(accesoriosTexto)}</p>` : ""}
        <p style="margin:0 0 8px"><strong>Colegio:</strong> ${escaparHtml(colegio)} · ${cantidadAlumnos} alumno${cantidadAlumnos !== 1 ? "s" : ""}</p>
        <p style="margin:0"><strong>Pago:</strong> ${escaparHtml(formaPago)}</p>
      </div>
    </div>
    <div style="background:#f9fafb;padding:14px 24px;font-size:.8rem;color:#9ca3af;border-top:1px solid #e5e7eb">
      Econnet · econnet.cl · Distribuidor Apple
    </div>
  </div>
</body>
</html>`;
}

export async function activarConvenio(req, res) {
  const { codigo } = req.body || {};

  if (!codigo) {
    return res.status(400).json({ ok: false, mensaje: "Debes ingresar un código de convenio." });
  }

  try {
    const registro = await prisma.codigoConvenio.findUnique({
      where: { codigo: codigo.trim().toUpperCase() },
      include: {
        convenio: {
          include: {
            productos: {
              where: { activo: true },
              include: {
                imagenes: { orderBy: [{ esPrincipal: "desc" }, { orden: "asc" }] },
                marca: { select: { nombre: true } },
              },
            },
          },
        },
      },
    });

    if (!registro || !registro.activo || !registro.convenio?.activo) {
      return res.status(400).json({ ok: false, mensaje: "Código de convenio no válido. Verifica e intenta nuevamente." });
    }

    const convenio = registro.convenio;

    if (req.usuario) {
      await prisma.usuario.update({
        where: { id: req.usuario.id },
        data: { convenioActivo: true, tipoConvenio: convenio.tipo },
      });
      logger.info("Convenio activado en cuenta", { usuarioId: req.usuario.id, tipo: convenio.tipo });
    }

    return res.json({
      ok: true,
      mensaje: `¡Convenio ${convenio.nombre} activado exitosamente!`,
      convenio: { tipo: convenio.tipo, nombre: convenio.nombre },
      productos: convenio.productos,
    });
  } catch (error) {
    logger.error("Error activando convenio", serializeError(error));
    return res.status(500).json({ ok: false, mensaje: "Error al activar el convenio." });
  }
}

export async function crearSolicitudConvenio(req, res) {
  const {
    modelo, cantidad, accesorios,
    nombreApoderado, rutApoderado, telefonoApoderado, emailApoderado,
    colegio, cantidadAlumnos, formaPago, observaciones,
  } = req.body || {};

  if (
    !modelo ||
    !cantidad ||
    !nombreApoderado ||
    !rutApoderado ||
    !telefonoApoderado ||
    !emailApoderado ||
    !colegio ||
    !formaPago
  ) {
    return res
      .status(400)
      .json({ ok: false, mensaje: "Faltan campos obligatorios." });
  }

  const datos = {
    modelo, cantidad, accesorios,
    nombreApoderado, rutApoderado, telefonoApoderado, emailApoderado,
    colegio, cantidadAlumnos: Number(cantidadAlumnos) || 1, formaPago, observaciones,
  };

  // Notificación interna
  try {
    const destino =
      process.env.PEDIDOS_NOTIF_EMAIL || "soporte@rids.cl";
    await enviarCorreoGraph({
      to: destino,
      subject: `Convenio SEK: ${nombreApoderado} · ${modelo} × ${Number(cantidad)}`,
      html: construirHtmlInterno(datos),
    });
    logger.info("Notificación interna convenio enviada", { emailApoderado });
  } catch (err) {
    logger.error(
      "Error enviando notificación interna convenio",
      serializeError(err)
    );
  }

  // Confirmación al apoderado
  try {
    await enviarCorreoGraph({
      to: emailApoderado,
      subject:
        "Recibimos tu solicitud de convenio iPad · Colegio SEK Chile",
      html: construirHtmlConfirmacion(datos),
    });
    logger.info("Confirmación de convenio enviada al apoderado", {
      emailApoderado,
    });
  } catch (err) {
    logger.error(
      "Error enviando confirmación convenio al apoderado",
      serializeError(err)
    );
  }

  return res
    .status(200)
    .json({ ok: true, mensaje: "Solicitud recibida correctamente." });
}
