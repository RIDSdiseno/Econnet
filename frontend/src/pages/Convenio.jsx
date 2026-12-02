import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { API_URL } from "../services/httpClient";

const globalCss = `
  .conv-hero-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; align-items: center; }
  .conv-footer-grid { display: grid; grid-template-columns: repeat(3,1fr); gap: 24px; }
  @media (max-width: 860px) {
    .conv-hero-grid { grid-template-columns: 1fr; }
    .conv-footer-grid { grid-template-columns: 1fr; }
  }
  .conv-products { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 16px; }
  .conv-form-grid { display: grid; grid-template-columns: 1fr 300px; gap: 24px; align-items: start; }
  @media (max-width: 860px) {
    .conv-form-grid { grid-template-columns: 1fr; }
    .conv-aside { display: none !important; }
  }
  details summary { list-style: none; }
  details summary::-webkit-details-marker { display: none; }
  .conv-trust { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; text-align: center; }
  @media (max-width: 640px) {
    .conv-trust { grid-template-columns: repeat(2, 1fr); }
  }
`;

const MODELOS = [
  {
    value: "iPad 11\" (M4) Wi-Fi 256 GB · Gris espacial",
    nombre: "iPad 11\" (M4) Wi-Fi 256 GB",
    color: "Gris espacial",
    tono: "gray",
    spec: "Ideal para clases, lectura y tareas diarias.",
    precio: 865538,
  },
  {
    value: "iPad (A16) Wi-Fi 512 GB · Plata",
    nombre: "iPad (A16) Wi-Fi 512 GB",
    color: "Plata",
    tono: "silver",
    spec: "El doble de espacio para apps, fotos y videos.",
    precio: 731136,
  },
  {
    value: "iPad Air 11\" (M4) Wi-Fi 256 GB · Gris espacial",
    nombre: "iPad Air 11\" (M4) Wi-Fi 256 GB",
    color: "Gris espacial",
    tono: "gray",
    spec: "Más liviano y potente, para cursos superiores.",
    precio: null,
  },
  {
    value: "iPad Air 11\" (M4) Wi-Fi 512 GB · Gris espacial",
    nombre: "iPad Air 11\" (M4) Wi-Fi 512 GB",
    color: "Gris espacial",
    tono: "gray",
    spec: "Máxima capacidad para proyectos y creatividad.",
    precio: 999900,
  },
];


const ACCESORIOS = [
  { value: "Apple Pencil", label: "Apple Pencil" },
  { value: "Teclado", label: "Teclado" },
  { value: "Funda protectora", label: "Funda protectora" },
  { value: "AppleCare", label: "AppleCare" },
];

function cleanRut(r) {
  return (r || "").replace(/[^0-9kK]/g, "").toUpperCase();
}

function validarRut(r) {
  const c = cleanRut(r);
  if (c.length < 8) return false;
  const b = c.slice(0, -1);
  const dv = c.slice(-1);
  let s = 0, m = 2;
  for (let i = b.length - 1; i >= 0; i--) {
    s += +b[i] * m;
    m = m === 7 ? 2 : m + 1;
  }
  const r11 = 11 - (s % 11);
  return (r11 === 11 ? "0" : r11 === 10 ? "K" : String(r11)) === dv;
}

function formatearRut(r) {
  const c = cleanRut(r);
  if (c.length < 2) return r;
  return c.slice(0, -1).replace(/\B(?=(\d{3})+(?!\d))/g, ".") + "-" + c.slice(-1);
}

function imgIpad() {
  return "/img/convenio/ipad-air-11.jpg";
}

export default function Convenio() {
  const [modelo, setModelo] = useState(null);
  const [cantidad, setCantidad] = useState(1);
  const [accesorios, setAccesorios] = useState([]);
  const [apoderado, setApoderado] = useState({
    nombre: "", rut: "", telefono: "", email: "",
  });
  const [colegio, setColegio] = useState("Colegio SEK Chile");
  const [cantidadAlumnos, setCantidadAlumnos] = useState(1);
  const [formaPago, setFormaPago] = useState("");
  const [observaciones, setObservaciones] = useState("");
  const [terminos, setTerminos] = useState(false);
  const [datosLey, setDatosLey] = useState(false);
  const [errores, setErrores] = useState({});
  const [loading, setLoading] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [errorGlobal, setErrorGlobal] = useState(null);

  function toggleAccesorio(val) {
    setAccesorios((prev) =>
      prev.includes(val) ? prev.filter((a) => a !== val) : [...prev, val]
    );
  }

  function validar() {
    const e = {};
    if (!modelo) e.modelo = "Elige uno de los 4 modelos.";
    if (!apoderado.nombre.trim()) e.nombre = "Ingresa tu nombre.";
    if (!validarRut(apoderado.rut)) e.rut = "RUT inválido.";
    if (!apoderado.telefono.trim()) e.telefono = "Ingresa tu teléfono.";
    if (!apoderado.email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/))
      e.email = "Correo inválido.";
    if (!colegio.trim()) e.colegio = "Ingresa el colegio.";
    if (!formaPago) e.formaPago = "Elige una forma de pago.";
    if (!terminos) e.terminos = "Debes aceptar para continuar.";
    if (!datosLey) e.datosLey = "Debes autorizar el uso de datos para continuar.";
    return e;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorGlobal(null);
    const e2 = validar();
    setErrores(e2);
    if (Object.keys(e2).length > 0) {
      const firstKey = Object.keys(e2)[0];
      const el = document.getElementById(`campo_${firstKey}`);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    setLoading(true);
    try {
      const payload = {
        modelo,
        cantidad,
        accesorios,
        nombreApoderado: apoderado.nombre.trim(),
        rutApoderado: formatearRut(apoderado.rut),
        telefonoApoderado: apoderado.telefono.trim(),
        emailApoderado: apoderado.email.trim(),
        colegio: colegio.trim(),
        cantidadAlumnos,
        formaPago,
        observaciones: observaciones.trim(),
      };

      const res = await fetch(`${API_URL}/api/convenio`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!data.ok) throw new Error(data.mensaje || "Error desconocido.");
      setEnviado(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setErrorGlobal(
        err.message || "No se pudo enviar la solicitud. Intenta nuevamente."
      );
    } finally {
      setLoading(false);
    }
  }

  const modeloActivo = MODELOS.find((m) => m.value === modelo);

  if (enviado) {
    return (
      <div style={styles.page}>
        <Topstrip />
        <Header />
        <div style={{ maxWidth: 600, margin: "60px auto", padding: "0 16px", textAlign: "center" }}>
          <div style={styles.doneRing}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
              <path d="M5 12.5l4.5 4.5L19 7.5" stroke="#047857" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
          </div>
          <h2 style={{ fontSize: "1.5rem", margin: "16px 0 10px" }}>¡Solicitud recibida!</h2>
          <p style={{ color: "#6b7280", maxWidth: 420, margin: "0 auto 24px" }}>
            Te escribiremos al correo indicado para confirmar el precio de convenio, los datos de pago y coordinar la entrega.
          </p>
          <Link to="/" style={styles.btnLine}>Volver al inicio</Link>
        </div>
        <SiteFooter />
      </div>
    );
  }

  return (
    <div style={styles.page}>
      <style>{globalCss}</style>
      <Topstrip />
      <Header />

      {/* Hero */}
      <section style={{ ...styles.hero, background: "linear-gradient(135deg, #fff 50%, #eef2ff 100%)" }}>
        <div style={styles.wrap}><div className="conv-hero-grid">
          {/* Imagen izquierda */}
          <div style={styles.heroImageCard}>
            <span style={{ ...styles.badge, position: "absolute", top: 14, left: 14, zIndex: 1 }}>Precio convenio</span>
            <img
              src="/img/convenio/ipads1.jpg"
              alt="iPad para el año escolar"
              style={{ width: "100%", display: "block", borderRadius: 4 }}
            />
          </div>

          {/* Texto derecha */}
          <div>
            <div style={styles.schoolBadge}>
              <div style={styles.sekBadge}>
                <img src="/img/convenio/SEK.png" alt="Colegio SEK Chile" style={{ height: 40, width: "auto" }} onError={(e) => { e.target.style.display = "none"; }} />
                <span style={{ fontWeight: 700, color: "#1e3a8a" }}>Colegio SEK Chile</span>
              </div>
              <span style={{ fontSize: ".85rem", color: "#6b7280" }}>Beneficio para familias SEK</span>
            </div>
            <h1 style={styles.h1}>iPad para el año escolar, con <mark style={{ background: "#fef08a", padding: "0 4px", borderRadius: 3 }}>precio especial</mark> para familias SEK</h1>
            <p style={styles.lead}>
              Reserva tu iPad o iPad Air a través del convenio Econnet. Eliges el equipo, dejas tus datos y te confirmamos el precio final antes de pagar.
            </p>
            <ul style={styles.checks}>
              {[
                "Equipos Apple nuevos, vendidos por Econnet como distribuidor Apple",
                "Precio exclusivo de convenio para apoderados",
                "Pago por transferencia o tarjeta de crédito",
                "Despacho a todo Chile",
                "Soporte técnico de RIDS para la configuración",
              ].map((txt) => (
                <li key={txt} style={styles.checkItem}>
                  <svg width="18" height="18" viewBox="0 0 20 20" style={{ flexShrink: 0 }}>
                    <circle cx="10" cy="10" r="10" fill="#ecfdf5" />
                    <path d="M5.5 10.3l3 2.9 6-6.2" fill="none" stroke="#047857" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  {txt}
                </li>
              ))}
            </ul>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 24 }}>
              <a href="#equipos" style={styles.btnBlack}>Ver equipos</a>
              <a href="#como" style={styles.btnLine}>Cómo funciona</a>
            </div>
          </div>
        </div></div>
      </section>

      {/* Trust badges */}
      <div style={{ background: "#f8faff", borderTop: "1px solid #e0e7ff", borderBottom: "1px solid #e0e7ff", padding: "20px 0" }}>
        <div style={styles.wrap}>
          <div className="conv-trust">
            {[
              {
                icon: <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="#4f46e5" strokeWidth="1.8"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.955 11.955 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z"/></svg>,
                title: "Productos Apple nuevos", sub: "Econnet, distribuidor Apple",
              },
              {
                icon: <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="#4f46e5" strokeWidth="1.8"><path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12"/></svg>,
                title: "Despacho a todo Chile", sub: "Coordinado con cada familia",
              },
              {
                icon: <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="#4f46e5" strokeWidth="1.8"><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z"/></svg>,
                title: "Transferencia o crédito", sub: "Pagas después de confirmar",
              },
              {
                icon: <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="#4f46e5" strokeWidth="1.8"><path strokeLinecap="round" strokeLinejoin="round" d="M11.42 15.17L17.25 21A2.652 2.652 0 0021 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.626 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 11-3.586-3.586l6.837-5.63m5.108-.233c.55-.164 1.163-.188 1.743-.14a4.5 4.5 0 004.486-6.336l-3.276 3.277a3.004 3.004 0 01-2.25-2.25l3.276-3.276a4.5 4.5 0 00-6.336 4.486c.091 1.076-.071 2.264-.904 2.95l-.102.085m-1.745 1.437L5.909 7.5H4.5L2.25 3.75l1.5-1.5L7.5 4.5v1.409l4.26 4.26m-1.745 1.437l1.745-1.437m6.615 8.206L15.75 15.75M4.867 19.125h.008v.008h-.008v-.008z"/></svg>,
                title: "Soporte RIDS", sub: "Configuración del equipo",
              },
            ].map((b) => (
              <div key={b.title} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
                <div style={{ width: 44, height: 44, borderRadius: "50%", background: "#eef2ff", display: "flex", alignItems: "center", justifyContent: "center" }}>{b.icon}</div>
                <strong style={{ fontSize: ".85rem", color: "#111827" }}>{b.title}</strong>
                <span style={{ fontSize: ".78rem", color: "#6b7280" }}>{b.sub}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Alianza logos */}
      <div style={{ background: "#fff", padding: "18px 0", borderBottom: "1px solid #e5e7eb" }}>
        <div style={{ ...styles.wrap, display: "flex", alignItems: "center", justifyContent: "center", gap: 28, flexWrap: "wrap" }}>
          <span style={{ fontSize: ".72rem", color: "#9ca3af", letterSpacing: ".08em", textTransform: "uppercase", fontWeight: 600 }}>Una alianza de</span>
          <img src="/img/logo.png" alt="Econnet" style={{ height: 26, opacity: .85 }} />
          <svg height="22" viewBox="0 0 814 1000" fill="#374151"><path d="M788.1 340.9c-5.8 4.5-108.2 62.2-108.2 190.5 0 148.4 130.3 200.9 134.2 202.2-.6 3.2-20.7 71.9-68.7 141.9-42.8 61.6-87.5 123.1-155.5 123.1s-85.5-39.5-164-39.5c-76 0-103.7 40.8-165.9 40.8s-105-37.5-155.5-120.8c-62.1-99.1-109.2-249.6-109.2-394.1 0-224.8 146.6-343.4 291-343.4 73.3 0 134.4 41.5 180.8 41.5 44.5 0 114.8-45.2 198.1-45.2l.5.3zm-200.9-176.4c37.7-45.2 64.8-107.4 64.8-169.6 0-8.9-.5-17.9-2-26.8-61.4 2.4-133.8 40.9-177.1 90.2-33.7 37.4-66.3 99.5-66.3 162.6 0 9.7 1.6 19.4 2.3 22.4 3.5.5 9.3 1.3 15.3 1.3 54.9 0 122.8-37.1 162.9-80.1z"/></svg>
          <img src="/img/convenio/rids.png" alt="RIDS" style={{ height: 26, opacity: .85 }} />
          <img src="/img/convenio/SEK.png" alt="SEK" style={{ height: 30, opacity: .85 }} />
        </div>
      </div>

      {/* Urgency band Black Friday */}
      <UrgencyBand />

      {/* Productos */}
      <section id="equipos" style={{ ...styles.band, background: "#f9fafb" }}>
        <div style={styles.wrap}>
          <div style={styles.secH}>
            <h2 style={styles.h2}>Elige tu iPad</h2>
            <p style={{ color: "#6b7280", margin: "0 0 6px" }}>4 modelos disponibles en el convenio.</p>
            <p style={{ color: "#059669", fontWeight: 700, fontSize: ".85rem", margin: 0 }}>
              ✓ Precios Validos para 150 unidades
            </p>
          </div>
          {errores.modelo && (
            <p id="campo_modelo" style={styles.errMsg}>{errores.modelo}</p>
          )}
          <div className="conv-products">
            {MODELOS.map((m) => {
              const sel = modelo === m.value;
              return (
                <label
                  key={m.value}
                  style={{ ...styles.pcard, ...(sel ? styles.pcardSel : {}) }}
                  onClick={() => { setModelo(m.value); setErrores((p) => ({ ...p, modelo: undefined })); }}
                >
                  <div style={styles.pcardImg}>
                    <span style={styles.badge}>Convenio SEK</span>
                    <span style={{ ...styles.badge, background: "#111827", left: "auto", right: 10 }}>Black Friday</span>
                    <img
                      src={imgIpad(m.tono)}
                      alt={m.nombre}
                      style={{ width: "100%", height: "100%", objectFit: "contain" }}
                    />
                  </div>
                  <div style={styles.pcardInfo}>
                    <span style={{ fontSize: ".75rem", color: "#6b7280" }}>Apple · vía Econnet</span>
                    <strong style={{ display: "block", margin: "4px 0" }}>{m.nombre}</strong>
                    <span style={{ fontSize: ".8rem", color: "#6b7280" }}>
                      <span style={{
                        display: "inline-block", width: 10, height: 10,
                        borderRadius: "50%", marginRight: 4,
                        background: m.tono === "gray" ? "#4a4c51" : "#dcdee1",
                        border: "1px solid #9ca3af", verticalAlign: "middle",
                      }} />
                      {m.color}
                    </span>
                    <p style={{ fontSize: ".82rem", color: "#9ca3af", margin: "6px 0 8px" }}>{m.spec}</p>
                    {m.precio && (
                      <div style={{ marginBottom: 10 }}>
                        <span style={{ fontSize: "1.05rem", fontWeight: 800, color: "#111827" }}>
                          ${m.precio.toLocaleString("es-CL")}
                        </span>
                        <span style={{ fontSize: ".72rem", color: "#9ca3af", marginLeft: 4 }}>+ IVA</span>
                      </div>
                    )}
                    <span style={{ ...styles.pick, ...(sel ? styles.pickSel : {}) }}>
                      {sel ? "✓ Seleccionado" : "Seleccionar"}
                    </span>
                  </div>
                </label>
              );
            })}
          </div>
        </div>
      </section>

      {/* Cómo funciona */}
      <section id="como" style={styles.band}>
        <div style={styles.wrap}>
          <div style={styles.secH}>
            <h2 style={styles.h2}>Cómo funciona</h2>
            <p style={{ color: "#6b7280", margin: 0 }}>Sin pagos en línea en este paso. Solo reservas tu equipo.</p>
          </div>
          <div style={styles.steps}>
            {[
              { n: "1", title: "Envía tu solicitud", desc: "Elige el iPad y completa los datos del apoderado y del alumno." },
              { n: "2", title: "Te confirmamos el precio", desc: "Econnet te escribe al correo con el valor de convenio y los datos de pago." },
              { n: "3", title: "Pagas y lo recibes", desc: "Pagas por transferencia o tarjeta de crédito y coordinamos la entrega." },
            ].map((s) => (
              <div key={s.n} style={styles.step}>
                <span style={styles.stepN}>{s.n}</span>
                <div>
                  <h3 style={{ margin: "0 0 6px", fontSize: "1rem" }}>{s.title}</h3>
                  <p style={{ margin: 0, color: "#6b7280", fontSize: ".9rem" }}>{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Formulario */}
      <section id="solicitud" style={{ ...styles.band, background: "#f9fafb" }}>
        <div style={styles.wrap}>
          <div style={styles.secH}>
            <h2 style={styles.h2}>Completa tu solicitud</h2>
            <p style={{ color: "#6b7280", margin: 0 }}>Toma menos de 3 minutos.</p>
          </div>

          <div className="conv-form-grid">
            <form onSubmit={handleSubmit} noValidate style={{ display: "flex", flexDirection: "column", gap: 16 }}>

              {errorGlobal && (
                <div style={styles.alertErr}>{errorGlobal}</div>
              )}

              {/* Sección 1 */}
              <div style={styles.box}>
                <h3 style={styles.boxTitle}><span style={styles.n}>1</span>Equipo y accesorios</h3>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  <div style={{ gridColumn: "1 / -1" }}>
                    <label style={styles.fieldLabel}>Equipo seleccionado</label>
                    <div style={{ fontWeight: 600, minHeight: 40, display: "flex", alignItems: "center", gap: 8 }}>
                      {modeloActivo
                        ? <>{modeloActivo.nombre} · {modeloActivo.color} <a href="#equipos" style={{ fontWeight: 400, color: "#6b7280", fontSize: ".85rem" }}>Cambiar</a></>
                        : <><span style={{ color: "#9ca3af" }}>Aún no eliges.</span> <a href="#equipos" style={{ color: "#111827" }}>Elegir ↑</a></>
                      }
                    </div>
                  </div>
                  <div>
                    <label style={styles.fieldLabel}>Cantidad</label>
                    <div style={styles.qty}>
                      <button type="button" style={styles.qBtn} onClick={() => setCantidad((c) => Math.max(1, c - 1))}>−</button>
                      <input
                        type="number" min="1" max="10" value={cantidad}
                        onChange={(e) => setCantidad(Math.min(10, Math.max(1, +e.target.value || 1)))}
                        style={{ ...styles.input, width: 60, textAlign: "center", padding: "8px 4px" }}
                      />
                      <button type="button" style={styles.qBtn} onClick={() => setCantidad((c) => Math.min(10, c + 1))}>+</button>
                    </div>
                  </div>
                  <div style={{ gridColumn: "1 / -1" }}>
                    <label style={styles.fieldLabel}>Accesorios <small style={{ color: "#9ca3af" }}>(opcional)</small></label>
                    <div style={styles.optsGrid}>
                      {ACCESORIOS.map((acc) => (
                        <label key={acc.value} style={styles.optLabel}>
                          <input
                            type="checkbox"
                            checked={accesorios.includes(acc.value)}
                            onChange={() => toggleAccesorio(acc.value)}
                            style={{ accentColor: "#111827" }}
                          />
                          <span>{acc.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Sección 2 */}
              <div style={styles.box}>
                <h3 style={styles.boxTitle}><span style={styles.n}>2</span>Datos del apoderado</h3>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  <div style={{ gridColumn: "1 / -1" }}>
                    <label id="campo_nombre" style={styles.fieldLabel}>Nombre completo</label>
                    <input
                      style={{ ...styles.input, ...(errores.nombre ? styles.inputErr : {}) }}
                      value={apoderado.nombre}
                      onChange={(e) => { setApoderado((p) => ({ ...p, nombre: e.target.value })); setErrores((p) => ({ ...p, nombre: undefined })); }}
                      autoComplete="name"
                    />
                    {errores.nombre && <span style={styles.errTxt}>{errores.nombre}</span>}
                  </div>
                  <div id="campo_rut">
                    <label style={styles.fieldLabel}>RUT</label>
                    <input
                      placeholder="12.345.678-9"
                      style={{ ...styles.input, ...(errores.rut ? styles.inputErr : {}) }}
                      value={apoderado.rut}
                      onChange={(e) => { setApoderado((p) => ({ ...p, rut: e.target.value })); setErrores((p) => ({ ...p, rut: undefined })); }}
                      onBlur={(e) => { if (validarRut(e.target.value)) setApoderado((p) => ({ ...p, rut: formatearRut(e.target.value) })); }}
                    />
                    {errores.rut && <span style={styles.errTxt}>{errores.rut}</span>}
                  </div>
                  <div id="campo_telefono">
                    <label style={styles.fieldLabel}>Teléfono</label>
                    <input
                      type="tel" placeholder="+56 9 1234 5678"
                      style={{ ...styles.input, ...(errores.telefono ? styles.inputErr : {}) }}
                      value={apoderado.telefono}
                      onChange={(e) => { setApoderado((p) => ({ ...p, telefono: e.target.value })); setErrores((p) => ({ ...p, telefono: undefined })); }}
                      autoComplete="tel"
                    />
                    {errores.telefono && <span style={styles.errTxt}>{errores.telefono}</span>}
                  </div>
                  <div id="campo_email" style={{ gridColumn: "1 / -1" }}>
                    <label style={styles.fieldLabel}>Correo electrónico</label>
                    <input
                      type="email" placeholder="nombre@correo.cl"
                      style={{ ...styles.input, ...(errores.email ? styles.inputErr : {}) }}
                      value={apoderado.email}
                      onChange={(e) => { setApoderado((p) => ({ ...p, email: e.target.value })); setErrores((p) => ({ ...p, email: undefined })); }}
                      autoComplete="email"
                    />
                    {errores.email && <span style={styles.errTxt}>{errores.email}</span>}
                  </div>
                </div>
              </div>

              {/* Sección 3 */}
              <div style={styles.box}>
                <h3 style={styles.boxTitle}><span style={styles.n}>3</span>Datos del alumno</h3>
                <div id="campo_colegio" style={{ marginBottom: 20 }}>
                  <label style={styles.fieldLabel}>Colegio / sede</label>
                  <input
                    style={{ ...styles.input, ...(errores.colegio ? styles.inputErr : {}) }}
                    value={colegio}
                    onChange={(e) => { setColegio(e.target.value); setErrores((p) => ({ ...p, colegio: undefined })); }}
                    autoComplete="organization"
                  />
                  {errores.colegio && <span style={styles.errTxt}>{errores.colegio}</span>}
                </div>
                <div>
                  <label style={styles.fieldLabel}>Cantidad de alumnos</label>
                  <div style={{ ...styles.qty, marginTop: 6 }}>
                    <button type="button" style={styles.qBtn} onClick={() => setCantidadAlumnos((c) => Math.max(1, c - 1))}>−</button>
                    <input
                      type="number" min="1" max="10" value={cantidadAlumnos}
                      onChange={(e) => setCantidadAlumnos(Math.min(10, Math.max(1, +e.target.value || 1)))}
                      style={{ ...styles.input, width: 70, textAlign: "center", padding: "8px 4px" }}
                    />
                    <button type="button" style={styles.qBtn} onClick={() => setCantidadAlumnos((c) => Math.min(10, c + 1))}>+</button>
                  </div>
                  <p style={{ margin: "8px 0 0", fontSize: ".8rem", color: "#9ca3af" }}>Máximo 10 alumnos por solicitud.</p>
                </div>
              </div>

              {/* Sección 4 */}
              <div style={styles.box}>
                <h3 style={styles.boxTitle}><span style={styles.n}>4</span>Forma de pago</h3>
                <div id="campo_formaPago" style={styles.payGrid}>
                  {[
                    { value: "Transferencia bancaria", sub: "Te enviamos los datos por correo" },
                    { value: "Tarjeta de crédito", sub: "Te enviamos las instrucciones por correo" },
                  ].map((op) => (
                    <label
                      key={op.value}
                      style={{
                        ...styles.optLabel,
                        ...styles.payOpt,
                        ...(formaPago === op.value ? styles.payOptSel : {}),
                      }}
                      onClick={() => { setFormaPago(op.value); setErrores((p) => ({ ...p, formaPago: undefined })); }}
                    >
                      <input type="radio" name="pago" value={op.value} checked={formaPago === op.value} onChange={() => {}} style={{ accentColor: "#111827" }} />
                      <span style={{ lineHeight: 1.4 }}>
                        {op.value}
                        <small style={{ display: "block", color: "#9ca3af", fontSize: ".8rem" }}>{op.sub}</small>
                      </span>
                    </label>
                  ))}
                </div>
                {errores.formaPago && <span style={styles.errTxt}>{errores.formaPago}</span>}

                <div style={{ marginTop: 16 }}>
                  <label style={styles.fieldLabel}>Comentarios <small style={{ color: "#9ca3af" }}>(opcional)</small></label>
                  <textarea
                    rows={3}
                    placeholder="Ej: necesito factura, horario de contacto preferido…"
                    style={{ ...styles.input, resize: "vertical" }}
                    value={observaciones}
                    onChange={(e) => setObservaciones(e.target.value)}
                  />
                </div>

                <label id="campo_terminos" style={styles.consentLabel}>
                  <input type="checkbox" checked={terminos} onChange={(e) => { setTerminos(e.target.checked); setErrores((p) => ({ ...p, terminos: undefined })); }} style={{ accentColor: "#111827", width: 18, height: 18, flexShrink: 0, marginTop: 2 }} />
                  <span>Declaro que los datos son correctos y entiendo que el precio de convenio está sujeto a validación del colegio y a disponibilidad de stock.</span>
                </label>
                {errores.terminos && <span style={styles.errTxt}>{errores.terminos}</span>}

                <label id="campo_datosLey" style={styles.consentLabel}>
                  <input type="checkbox" checked={datosLey} onChange={(e) => { setDatosLey(e.target.checked); setErrores((p) => ({ ...p, datosLey: undefined })); }} style={{ accentColor: "#111827", width: 18, height: 18, flexShrink: 0, marginTop: 2 }} />
                  <span>Autorizo a Econnet a usar mis datos y los del alumno solo para gestionar esta compra, conforme a la Ley N° 21.719.</span>
                </label>
                {errores.datosLey && <span style={styles.errTxt}>{errores.datosLey}</span>}

                <button type="submit" disabled={loading} style={{ ...styles.btnBlack, marginTop: 20, width: "100%", justifyContent: "center", opacity: loading ? 0.7 : 1 }}>
                  {loading ? "Enviando…" : "Enviar solicitud"}
                </button>
              </div>
            </form>

            {/* Resumen lateral */}
            <aside className="conv-aside" style={styles.aside}>
              <div style={styles.asideTop}>
                <img
                  src={imgIpad(modeloActivo?.tono || "silver")}
                  alt="iPad"
                  style={{ height: 72, width: 60, objectFit: "contain", borderRadius: 6, background: "#f9fafb" }}
                />
                <div>
                  <strong style={{ display: "block", lineHeight: 1.3 }}>
                    {modeloActivo?.nombre || "Elige tu iPad"}
                  </strong>
                  <span style={{ fontSize: ".8rem", color: "#6b7280" }}>
                    {modeloActivo?.color || "Selecciona un modelo arriba"}
                  </span>
                </div>
              </div>
              <div style={styles.asideBody}>
                <dl style={styles.dl}>
                  <dt>Cantidad</dt><dd>{cantidad}</dd>
                  <dt>Accesorios</dt><dd>{accesorios.length ? accesorios.join(", ") : "Ninguno"}</dd>
                  <dt>Pago</dt><dd>{formaPago || "Por elegir"}</dd>
                </dl>
                <div style={styles.priceRow}>
                  <b>Precio</b>
                  <span style={{ color: "#059669", fontWeight: 600 }}>Convenio SEK</span>
                </div>
                <p style={{ fontSize: ".78rem", color: "#9ca3af", margin: "12px 0 0" }}>
                  Te confirmamos el precio final por correo. No se cobra nada al enviar.
                </p>
                <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 8, fontSize: ".8rem", color: "#6b7280", borderTop: "1px solid #e5e7eb", paddingTop: 12 }}>
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <svg width="14" height="14" viewBox="0 0 20 20"><circle cx="10" cy="10" r="10" fill="#ecfdf5" /><path d="M5.5 10.3l3 2.9 6-6.2" fill="none" stroke="#047857" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    Venta y despacho: Econnet
                  </div>
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <svg width="14" height="14" viewBox="0 0 20 20"><circle cx="10" cy="10" r="10" fill="#ecfdf5" /><path d="M5.5 10.3l3 2.9 6-6.2" fill="none" stroke="#047857" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    Soporte técnico: RIDS
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" style={styles.band}>
        <div style={styles.wrap}>
          <div style={styles.secH}><h2 style={styles.h2}>Preguntas frecuentes</h2></div>
          <div style={{ display: "grid", gap: 10, maxWidth: 760 }}>
            {[
              { q: "¿Tengo que pagar al enviar el formulario?", a: "No. El formulario es solo una solicitud. Te escribimos con el precio de convenio y recién ahí decides si pagas." },
              { q: "¿Qué formas de pago aceptan?", a: "Transferencia bancaria o tarjeta de crédito. Te enviamos las instrucciones de pago al correo que indiques." },
              { q: "¿Puedo pedir más de un iPad?", a: "Sí. Ajusta la cantidad y agrega a cada alumno en el mismo formulario." },
              { q: "¿Puedo corregir mi solicitud?", a: "Sí. Escríbenos a soporte@rids.cl y te ayudamos a actualizar los datos." },
            ].map((faq) => (
              <details key={faq.q} style={styles.details}>
                <summary style={styles.summary}>{faq.q} <span style={{ color: "#9ca3af", fontWeight: 400 }}>+</span></summary>
                <p style={{ margin: "0 0 16px", color: "#6b7280" }}>{faq.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}

const END = new Date("2026-12-05T03:00:00Z").getTime();

function useCountdown(target) {
  const [left, setLeft] = useState(() => Math.max(0, target - Date.now()));
  useEffect(() => {
    const id = setInterval(() => setLeft(Math.max(0, target - Date.now())), 1000);
    return () => clearInterval(id);
  }, [target]);
  return {
    d: Math.floor(left / 86400000),
    h: Math.floor((left % 86400000) / 3600000),
    m: Math.floor((left % 3600000) / 60000),
    s: Math.floor((left % 60000) / 1000),
  };
}

function UrgencyBand() {
  const { d, h, m, s } = useCountdown(END);
  const pad = (n) => String(n).padStart(2, "0");
  const parts = [
    { val: pad(d), lbl: "DÍAS" },
    { val: pad(h), lbl: "HORAS" },
    { val: pad(m), lbl: "MIN" },
    { val: pad(s), lbl: "SEG" },
  ];
  return (
    <div style={{
      background: "radial-gradient(ellipse at 80% 50%, #78350f 0%, #1c1917 55%, #0c0a09 100%)",
      padding: "52px 0",
      color: "#fff",
    }}>
      <div style={{ ...styles.wrap, display: "grid", gridTemplateColumns: "1fr auto", gap: 40, alignItems: "center" }}>
        {/* Texto izquierda */}
        <div>
          <span style={{
            display: "inline-block", background: "#facc15", color: "#111827",
            fontSize: ".72rem", fontWeight: 800, letterSpacing: ".1em",
            padding: "4px 12px", borderRadius: 99, marginBottom: 18,
            textTransform: "uppercase",
          }}>
            Oferta especial · Hasta el viernes 4 de diciembre
          </span>
          <h2 style={{ fontSize: "clamp(1.4rem, 3.5vw, 2rem)", fontWeight: 800, margin: "0 0 16px", lineHeight: 1.2, color: "#fff" }}>
            Reserva tu iPad con precio<br />de convenio SEK
          </h2>
          <p style={{ margin: 0, color: "#a8a29e", fontSize: ".9rem", maxWidth: 400, lineHeight: 1.6 }}>
            Envía tu solicitud antes del viernes 4 de diciembre a las 23:59.<br />
            Te confirmamos el precio por correo y no pagas nada al reservar.
          </p>
        </div>

        {/* Countdown + botón derecha */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
          <div style={{ display: "flex", gap: 10 }}>
            {parts.map((p) => (
              <div key={p.lbl} style={{
                background: "rgba(255,255,255,.1)", border: "1px solid rgba(255,255,255,.15)",
                borderRadius: 10, padding: "14px 18px", textAlign: "center", minWidth: 68,
                backdropFilter: "blur(4px)",
              }}>
                <div style={{ fontSize: "1.8rem", fontWeight: 800, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{p.val}</div>
                <div style={{ fontSize: ".65rem", color: "#a8a29e", letterSpacing: ".08em", marginTop: 4 }}>{p.lbl}</div>
              </div>
            ))}
          </div>
          <a href="#solicitud" style={{
            display: "inline-block", background: "#fff", color: "#111827",
            fontWeight: 700, fontSize: ".95rem", padding: "12px 28px",
            borderRadius: 10, textDecoration: "none", width: "100%", textAlign: "center",
            transition: "background .15s",
          }}>
            Reservar ahora
          </a>
        </div>
      </div>
    </div>
  );
}

function Topstrip() {
  const { d, h, m, s } = useCountdown(END);
  const countdown = `${d}d ${String(h).padStart(2,"0")}h ${String(m).padStart(2,"0")}m ${String(s).padStart(2,"0")}s`;
  return (
    <div style={styles.strip}>
      <div style={{ ...styles.wrap, display: "flex", alignItems: "center", justifyContent: "center", gap: 10, flexWrap: "wrap" }}>
        <b>Oferta especial · Hasta el viernes 4 de diciembre</b>
        <span style={{ color: "#facc15", fontWeight: 700 }}>· Termina en {countdown}</span>
        <span style={{ opacity: .75 }}>· Convenio Colegio SEK Chile · Econnet, distribuidor de productos Apple</span>
      </div>
    </div>
  );
}

function Header() {
  return (
    <header style={styles.siteHeader}>
      <div style={{ ...styles.wrap, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
        <Link to="/">
          <img src="/img/logo.png" alt="Econnet · Domina la tecnología" style={{ height: 36, width: "auto" }} />
        </Link>
        <div style={{ display: "flex", alignItems: "center", gap: 20, fontSize: ".82rem", color: "#6b7280" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
            {/* Apple SVG */}
            <svg height="18" viewBox="0 0 814 1000" fill="#111827"><path d="M788.1 340.9c-5.8 4.5-108.2 62.2-108.2 190.5 0 148.4 130.3 200.9 134.2 202.2-.6 3.2-20.7 71.9-68.7 141.9-42.8 61.6-87.5 123.1-155.5 123.1s-85.5-39.5-164-39.5c-76 0-103.7 40.8-165.9 40.8s-105-37.5-155.5-120.8c-62.1-99.1-109.2-249.6-109.2-394.1 0-224.8 146.6-343.4 291-343.4 73.3 0 134.4 41.5 180.8 41.5 44.5 0 114.8-45.2 198.1-45.2l.5.3zm-200.9-176.4c37.7-45.2 64.8-107.4 64.8-169.6 0-8.9-.5-17.9-2-26.8-61.4 2.4-133.8 40.9-177.1 90.2-33.7 37.4-66.3 99.5-66.3 162.6 0 9.7 1.6 19.4 2.3 22.4 3.5.5 9.3 1.3 15.3 1.3 54.9 0 122.8-37.1 162.9-80.1z"/></svg>
            <span style={{ color: "#374151", fontWeight: 500 }}>Distribuidor de productos Apple</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
            en alianza con
            <img src="/img/convenio/rids.png" alt="RIDS" style={{ height: 30, width: "auto" }} />
          </div>
        </div>
      </div>
    </header>
  );
}

function SiteFooter() {
  return (
    <footer style={styles.siteFooter}>
      <div style={{ ...styles.wrap, paddingBlock: "32px" }}>
        <div className="conv-footer-grid">
          <div>
            <img src="/img/logo.png" alt="Econnet" style={{ height: 28, marginBottom: 8, filter: "brightness(0) invert(1)" }} />
            <p style={{ margin: 0, fontSize: ".85rem", color: "#9ca3af" }}>Domina la tecnología. Distribuidor de productos Apple.</p>
            <p style={{ margin: "4px 0 0", fontSize: ".85rem", color: "#9ca3af" }}>econnet.cl</p>
          </div>
          <div>
            <img src="/img/convenio/rids.png" alt="RIDS" style={{ height: 28, marginBottom: 8, filter: "brightness(0) invert(1)", opacity: .85 }} />
            <p style={{ margin: 0, fontSize: ".85rem", color: "#9ca3af" }}>Soluciones tecnológicas e informáticas. Soporte y configuración.</p>
            <p style={{ margin: "4px 0 0", fontSize: ".85rem", color: "#9ca3af" }}>rids.cl</p>
          </div>
          <div>
            <h4 style={{ color: "#fff", margin: "0 0 8px", fontSize: ".9rem" }}>Convenio Colegio SEK Chile</h4>
            <p style={{ margin: 0, fontSize: ".85rem", color: "#9ca3af" }}>Beneficio exclusivo para apoderados de la comunidad SEK.</p>
          </div>
        </div>
        <p style={{ margin: "24px 0 0", fontSize: ".75rem", color: "#4b5563", borderTop: "1px solid #1f2937", paddingTop: 16 }}>
          iPad y iPad Air son marcas de Apple Inc. Imágenes de producto referenciales. Precios y stock sujetos a confirmación.
        </p>
      </div>
    </footer>
  );
}

const styles = {
  page: { fontFamily: "Inter, system-ui, Arial, sans-serif", color: "#111827", lineHeight: 1.5, background: "#fff" },
  wrap: { maxWidth: 1120, margin: "0 auto", padding: "0 16px" },
  strip: { background: "#111827", color: "#fff", fontSize: ".82rem", textAlign: "center", padding: "10px 16px" },
  siteHeader: { background: "#fff", borderBottom: "1px solid #e5e7eb", padding: "14px 0", position: "sticky", top: 0, zIndex: 50 },
  siteFooter: { background: "#111827" },
  hero: { padding: "48px 0 56px" },
  heroGrid: { maxWidth: 680 },
  heroImageCard: { position: "relative", background: "#fff", border: "1px solid #e5e7eb", borderRadius: 16, overflow: "hidden", boxShadow: "0 4px 24px rgba(0,0,0,.07)" },
  h1: { fontSize: "clamp(1.5rem, 4vw, 2.2rem)", fontWeight: 700, margin: "12px 0 14px", lineHeight: 1.2 },
  lead: { fontSize: "1rem", color: "#374151", margin: "0 0 20px" },
  h2: { fontSize: "1.5rem", fontWeight: 700, margin: "0 0 6px" },
  schoolBadge: { display: "inline-flex", flexDirection: "column", marginBottom: 8 },
  sekBadge: { display: "inline-flex", alignItems: "center", gap: 8, background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: 8, padding: "6px 12px" },
  checks: { listStyle: "none", padding: 0, margin: "0 0 4px", display: "flex", flexDirection: "column", gap: 8 },
  checkItem: { display: "flex", alignItems: "center", gap: 8, fontSize: ".9rem", color: "#374151" },
  band: { padding: "48px 0" },
  secH: { marginBottom: 28 },
  products: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 16 },
  pcard: { display: "flex", flexDirection: "column", border: "2px solid #e5e7eb", borderRadius: 14, overflow: "hidden", cursor: "pointer", background: "#fff", transition: "border-color .15s", userSelect: "none" },
  pcardSel: { borderColor: "#111827", boxShadow: "0 0 0 3px rgba(17,24,39,.12)" },
  pcardImg: { background: "#f9fafb", display: "flex", justifyContent: "center", alignItems: "center", padding: "32px 16px 16px", position: "relative", minHeight: 160 },
  badge: { position: "absolute", top: 10, left: 10, background: "#059669", color: "#fff", fontSize: ".72rem", fontWeight: 700, padding: "2px 10px", borderRadius: 99 },
  pcardInfo: { padding: "14px 16px 16px", display: "flex", flexDirection: "column" },
  pick: { display: "inline-block", marginTop: "auto", padding: "6px 14px", borderRadius: 8, border: "1.5px solid #e5e7eb", fontSize: ".82rem", fontWeight: 600, textAlign: "center", background: "#f9fafb" },
  pickSel: { background: "#111827", color: "#fff", borderColor: "#111827" },
  steps: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 24 },
  step: { display: "flex", gap: 14, alignItems: "flex-start" },
  stepN: { background: "#111827", color: "#fff", borderRadius: "50%", width: 32, height: 32, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, flexShrink: 0 },
  formGrid: { display: "grid", gridTemplateColumns: "1fr 300px", gap: 24, alignItems: "start" },
  box: { background: "#fff", border: "1px solid #e5e7eb", borderRadius: 14, padding: "22px 20px" },
  boxTitle: { fontSize: "1rem", fontWeight: 700, margin: "0 0 18px", display: "flex", alignItems: "center", gap: 10 },
  n: { background: "#111827", color: "#fff", borderRadius: "50%", width: 26, height: 26, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: ".82rem", fontWeight: 700, flexShrink: 0 },
  fieldLabel: { display: "block", fontSize: ".85rem", fontWeight: 600, color: "#374151", marginBottom: 6 },
  input: { width: "100%", padding: "9px 12px", borderRadius: 8, border: "1.5px solid #d1d5db", fontSize: ".95rem", outline: "none", boxSizing: "border-box", fontFamily: "inherit", background: "#fff" },
  inputErr: { borderColor: "#ef4444" },
  errTxt: { color: "#ef4444", fontSize: ".8rem", marginTop: 4, display: "block" },
  errMsg: { background: "#fef2f2", border: "1px solid #fecaca", color: "#991b1b", padding: "10px 14px", borderRadius: 8, fontSize: ".9rem" },
  alertErr: { background: "#fef2f2", border: "1px solid #fecaca", color: "#991b1b", padding: "12px 16px", borderRadius: 10, fontSize: ".9rem" },
  qty: { display: "flex", alignItems: "center", gap: 8 },
  qBtn: { width: 36, height: 36, borderRadius: 8, border: "1.5px solid #d1d5db", background: "#fff", fontSize: "1.2rem", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 500 },
  optsGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 10, marginTop: 8 },
  optLabel: { display: "flex", gap: 8, alignItems: "center", fontSize: ".9rem", cursor: "pointer" },
  studentBox: { background: "#f9fafb", borderRadius: 10, padding: "14px 16px", border: "1px solid #e5e7eb" },
  linkBtn: { background: "none", border: "none", color: "#6b7280", cursor: "pointer", fontSize: ".85rem", padding: 0, textDecoration: "underline" },
  payGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 6 },
  payOpt: { border: "1.5px solid #e5e7eb", borderRadius: 10, padding: "10px 14px", cursor: "pointer", background: "#fff", alignItems: "flex-start" },
  payOptSel: { borderColor: "#111827", background: "#f9fafb" },
  consentLabel: { display: "flex", gap: 10, alignItems: "flex-start", fontSize: ".87rem", color: "#374151", cursor: "pointer", marginTop: 14, lineHeight: 1.5 },
  btnBlack: { display: "inline-flex", alignItems: "center", gap: 8, background: "#111827", color: "#fff", border: "none", borderRadius: 10, padding: "11px 24px", fontWeight: 700, fontSize: ".95rem", cursor: "pointer", textDecoration: "none" },
  btnLine: { display: "inline-flex", alignItems: "center", background: "#fff", color: "#111827", border: "1.5px solid #d1d5db", borderRadius: 10, padding: "10px 22px", fontWeight: 600, fontSize: ".92rem", cursor: "pointer", textDecoration: "none" },
  aside: { border: "1px solid #e5e7eb", borderRadius: 14, background: "#fff", overflow: "hidden", position: "sticky", top: 90 },
  asideTop: { background: "#f9fafb", padding: "16px", display: "flex", gap: 14, alignItems: "center", borderBottom: "1px solid #e5e7eb" },
  asideBody: { padding: 16 },
  dl: { display: "grid", gridTemplateColumns: "auto 1fr", gap: "8px 12px", fontSize: ".87rem", margin: 0 },
  priceRow: { display: "flex", justifyContent: "space-between", alignItems: "baseline", borderTop: "1px solid #e5e7eb", paddingTop: 12, marginTop: 12 },
  doneRing: { width: 60, height: 60, borderRadius: "50%", background: "#ecfdf5", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto" },
  details: { border: "1px solid #e5e7eb", borderRadius: 12, background: "#fff", padding: "0 18px" },
  summary: { cursor: "pointer", fontWeight: 600, padding: "16px 0", listStyle: "none", display: "flex", justifyContent: "space-between", gap: 12 },
};
