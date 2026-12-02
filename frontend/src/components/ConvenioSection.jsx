import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { obtenerProductos } from "../services/api";
import { API_URL } from "../services/httpClient";

const ETIQUETA_CSS = `
@keyframes shimmer-conv {
  0%   { background-position: -200% center; }
  100% { background-position:  200% center; }
}
.conv-badge-shine {
  background: linear-gradient(90deg,#b8860b 0%,#ffd700 40%,#b8860b 60%,#ffd700 100%);
  background-size: 200% auto;
  animation: shimmer-conv 2.5s linear infinite;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}
.conv-card:hover { transform: translateY(-4px); box-shadow: 0 12px 32px rgba(0,0,0,.18); }
.conv-card { transition: transform .22s, box-shadow .22s; }
.conv-logo-box {
  background: rgba(255,255,255,0.08);
  border: 1.5px solid rgba(255,215,0,0.25);
  border-radius: 18px;
  padding: 18px 32px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  backdrop-filter: blur(8px);
  box-shadow: 0 8px 32px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.1);
}
.conv-btn-login {
  background: linear-gradient(135deg,#ffd700,#e6a800);
  color: #0f172a; border: none; border-radius: 12px;
  padding: 14px 36px; font-weight: 800; font-size: 0.95rem;
  cursor: pointer; letter-spacing: 0.02em;
  box-shadow: 0 4px 16px rgba(255,215,0,0.35);
  transition: transform .18s, box-shadow .18s;
}
.conv-btn-login:hover { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(255,215,0,0.45); }
.conv-input {
  flex: 1; padding: 13px 18px; border-radius: 12px;
  border: 1.5px solid rgba(255,255,255,0.15);
  background: rgba(255,255,255,0.07); color: #fff; font-size: 0.9rem;
  outline: none; backdrop-filter: blur(4px);
  transition: border-color .2s;
}
.conv-input:focus { border-color: rgba(255,215,0,0.5); }
.conv-input::placeholder { color: #64748b; }
.conv-divider {
  width: 1px;
  background: linear-gradient(to bottom, transparent, rgba(255,215,0,0.3), transparent);
  flex-shrink: 0;
  align-self: stretch;
}
`;

function BadgeConvenio({ tipo = "SEK" }) {
  return (
    <div style={{
      position: "absolute", top: 0, left: 0,
      background: "linear-gradient(135deg,#0f172a 60%,#1e3a5f 100%)",
      color: "#fff",
      fontSize: "0.6rem",
      fontWeight: 800,
      letterSpacing: "0.08em",
      padding: "4px 10px 4px 8px",
      borderRadius: "0 0 10px 0",
      display: "flex", alignItems: "center", gap: 4,
      zIndex: 10,
      boxShadow: "2px 2px 8px rgba(0,0,0,.35)",
    }}>
      <svg width="11" height="11" viewBox="0 0 24 24" fill="#ffd700">
        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
      </svg>
      <span style={{ color: "#ffd700", letterSpacing: "0.1em" }}>CONVENIO {tipo}</span>
    </div>
  );
}

function ProductoConvenioCard({ producto, token }) {
  const navigate = useNavigate();
  const imagen = producto.imagenes?.find(i => i.esPrincipal)?.url
    || producto.imagenes?.[0]?.url
    || "/img/productos/producto.png";

  const precio = new Intl.NumberFormat("es-CL", {
    style: "currency", currency: "CLP", maximumFractionDigits: 0,
  }).format(producto.precio);

  return (
    <div
      className="conv-card"
      onClick={() => navigate(`/producto/${producto.id}`)}
      style={{
        background: "#fff",
        borderRadius: 16,
        overflow: "hidden",
        cursor: "pointer",
        position: "relative",
        border: "1.5px solid #e2e8f0",
      }}
    >
      <BadgeConvenio tipo={producto.tipoConvenio || "SEK"} />

      <div style={{
        height: 200, background: "#f8fafc",
        display: "flex", alignItems: "center", justifyContent: "center",
        padding: 20,
      }}>
        <img
          src={imagen}
          alt={producto.nombre}
          style={{ maxHeight: "100%", maxWidth: "100%", objectFit: "contain" }}
          onError={e => { e.target.src = "/img/productos/producto.png"; }}
        />
      </div>

      <div style={{ padding: "16px 18px 20px" }}>
        <p style={{
          fontSize: "0.68rem", color: "#94a3b8", margin: "0 0 5px",
          textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.08em",
        }}>
          {producto.marca?.nombre}
        </p>
        <p style={{
          fontSize: "0.88rem", color: "#1e293b", margin: "0 0 14px",
          fontWeight: 600, lineHeight: 1.45,
          display: "-webkit-box", WebkitLineClamp: 2,
          WebkitBoxOrient: "vertical", overflow: "hidden",
        }}>
          {producto.nombre}
        </p>
        <p style={{
          fontSize: "1.25rem", fontWeight: 800, color: "#0f172a", margin: "0 0 3px",
        }}>
          {precio}
        </p>
        <p style={{ fontSize: "0.7rem", color: "#94a3b8", margin: 0 }}>
          Precio convenio · IVA incluido
        </p>
      </div>
    </div>
  );
}

export default function ConvenioSection() {
  const { usuario, token, estaLogueado, refreshUsuario } = useAuth();

  const [codigo, setCodigo] = useState("");
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const [exito, setExito] = useState("");
  const [productos, setProductos] = useState([]);
  const [convenioActivo, setConvenioActivo] = useState(null);
  const inputRef = useRef(null);

  const tieneConvenioUsuario = usuario?.convenioActivo === true;
  const tokenActual = token || localStorage.getItem("token");

  // Cargar productos si el usuario ya tiene convenio activo en su cuenta
  useEffect(() => {
    if (!tieneConvenioUsuario || !tokenActual) return;
    obtenerProductos({ limit: 100 }, tokenActual).then(lista => {
      setProductos(lista.filter(p => p.esConvenio));
    }).catch(() => {});
  }, [tieneConvenioUsuario, tokenActual]);

  // Restaurar convenio desde localStorage si se activó sin sesión
  useEffect(() => {
    if (tieneConvenioUsuario) return;
    try {
      const guardado = localStorage.getItem("convenio_activo");
      if (guardado) {
        const parsed = JSON.parse(guardado);
        setConvenioActivo(parsed.convenio);
        setProductos(parsed.productos || []);
      }
    } catch {}
  }, [tieneConvenioUsuario]);

  const activar = async () => {
    if (!codigo.trim()) { setError("Ingresa el código de convenio."); return; }
    setError(""); setExito(""); setCargando(true);
    try {
      const headers = { "Content-Type": "application/json" };
      if (tokenActual) headers["Authorization"] = `Bearer ${tokenActual}`;
      const res = await fetch(`${API_URL}/convenio/activar`, {
        method: "POST",
        headers,
        body: JSON.stringify({ codigo: codigo.trim() }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.mensaje || "Código no válido."); return; }
      setExito(data.mensaje);
      setConvenioActivo(data.convenio);
      setProductos(data.productos || []);
      localStorage.setItem("convenio_activo", JSON.stringify({
        convenio: data.convenio,
        productos: data.productos || [],
      }));
      if (estaLogueado) await refreshUsuario();
    } catch {
      setError("Error de conexión. Intenta nuevamente.");
    } finally {
      setCargando(false);
    }
  };

  const tieneConvenio = tieneConvenioUsuario || !!convenioActivo;

  if (tieneConvenio && productos.length === 0) return null;

  if (!tieneConvenio) {
    return (
      <>
        <style>{ETIQUETA_CSS}</style>
        <section style={{
          background: "linear-gradient(135deg,#0f172a 0%,#1e3a5f 50%,#0f172a 100%)",
          padding: "40px 24px", margin: "32px 0",
        }}>
          <div style={{ maxWidth: 560, margin: "0 auto", textAlign: "center" }}>
            <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 10, marginBottom: 20 }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="#ffd700">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
              </svg>
              <span style={{ color: "#ffd700", fontWeight: 800, fontSize: "0.75rem", letterSpacing: "0.15em", textTransform: "uppercase" }}>
                Programa Exclusivo
              </span>
            </div>
            <div style={{ display: "flex", justifyContent: "center", marginBottom: 22 }}>
              <div style={{
                background: "#fff", borderRadius: 16, padding: "16px 36px",
                display: "inline-flex", alignItems: "center", justifyContent: "center",
                boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
              }}>
                <img src="/img/convenio/SEK.png" alt="Colegio SEK Chile" style={{ height: 68, objectFit: "contain" }} />
              </div>
            </div>
            <h2 style={{ color: "#fff", fontSize: "clamp(1.3rem,3vw,1.8rem)", fontWeight: 800, margin: "0 0 8px" }}>
              Activa tu Convenio Institucional
            </h2>
            <p style={{ color: "#94a3b8", margin: "0 0 28px", fontSize: "0.9rem" }}>
              Ingresa el código entregado por tu institución para acceder a precios exclusivos.
            </p>
            <div style={{ display: "flex", gap: 10, maxWidth: 420, margin: "0 auto 12px" }}>
              <input
                ref={inputRef}
                value={codigo}
                onChange={e => { setCodigo(e.target.value); setError(""); }}
                onKeyDown={e => e.key === "Enter" && activar()}
                placeholder="Ingresa tu código de convenio"
                disabled={cargando}
                style={{
                  flex: 1, padding: "12px 16px", borderRadius: 10,
                  border: error ? "1.5px solid #ef4444" : "1.5px solid #334155",
                  background: "#1e293b", color: "#fff", fontSize: "0.9rem",
                  outline: "none",
                }}
              />
              <button
                onClick={activar}
                disabled={cargando}
                style={{
                  background: cargando ? "#334155" : "linear-gradient(135deg,#ffd700,#b8860b)",
                  color: "#0f172a", border: "none", borderRadius: 10,
                  padding: "12px 22px", fontWeight: 800, fontSize: "0.88rem",
                  cursor: cargando ? "not-allowed" : "pointer", whiteSpace: "nowrap",
                }}
              >
                {cargando ? "..." : "Activar"}
              </button>
            </div>
            {error && <p style={{ color: "#f87171", fontSize: "0.82rem", margin: "0 0 4px" }}>{error}</p>}
            {exito && <p style={{ color: "#4ade80", fontSize: "0.88rem", fontWeight: 700, margin: 0 }}>✅ {exito}</p>}
          </div>
        </section>
      </>
    );
  }

  // Convenio activo — mostrar productos
  return (
    <>
      <style>{ETIQUETA_CSS}</style>
      <section style={{ margin: "40px 0 48px" }}>

        {/* Banner convenio activo */}
        <div style={{
          background: "linear-gradient(135deg,#0f172a 0%,#1a3a60 50%,#0f172a 100%)",
          padding: "36px 32px",
          borderRadius: 20,
          maxWidth: 1200,
          margin: "0 auto 32px",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
            <div style={{
              background: "linear-gradient(135deg,#ffd700,#b8860b)",
              borderRadius: "50%", width: 48, height: 48,
              display: "flex", alignItems: "center", justifyContent: "center",
              flexShrink: 0,
              boxShadow: "0 0 20px rgba(255,215,0,0.3)",
            }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
              </svg>
            </div>
            <div>
              <p style={{ margin: "0 0 4px", color: "#ffd700", fontWeight: 800, fontSize: "0.72rem", letterSpacing: "0.14em", textTransform: "uppercase" }}>
                ✦ Acceso Exclusivo Activo
              </p>
              <p style={{ margin: 0, color: "#fff", fontWeight: 700, fontSize: "1.15rem" }}>
                Convenio {usuario?.tipoConvenio || convenioActivo?.tipo || "SEK"} — Precios institucionales
              </p>
            </div>
            <p style={{ color: "#64748b", margin: 0, fontSize: "0.83rem", marginLeft: "auto" }}>
              Precios exclusivos para miembros del convenio · No compartir
            </p>
          </div>
        </div>

        {/* Encabezado del grid */}
        <div style={{ maxWidth: 1200, margin: "0 auto", padding: "0 0 20px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{
              display: "inline-flex", alignItems: "center", gap: 6,
              background: "linear-gradient(135deg,#ffd700,#b8860b)",
              color: "#0f172a", borderRadius: 20, padding: "5px 14px",
              fontSize: "0.72rem", fontWeight: 800, letterSpacing: "0.1em",
              textTransform: "uppercase",
            }}>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
              </svg>
              Exclusivo Convenio
            </span>
            <h3 style={{ margin: 0, color: "#0f172a", fontWeight: 700, fontSize: "1.1rem" }}>
              Productos disponibles para ti
            </h3>
          </div>
        </div>

        {/* Grid de productos */}
        <div style={{ maxWidth: 1200, margin: "0 auto" }}>
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
            gap: 24,
          }}>
            {productos.map(p => (
              <ProductoConvenioCard key={p.id} producto={p} token={tokenActual} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
