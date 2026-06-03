'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabaseClient'
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Circle,
  Polyline
} from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {
  MapPin, RefreshCw, Save, ShieldCheck, Navigation,
  CheckCircle2, AlertTriangle, Loader2, Ruler, Home, Info
} from 'lucide-react'

// FIX ICONOS LEAFLET
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet/dist/images/marker-icon-2x.png',
  iconUrl:       'https://unpkg.com/leaflet/dist/images/marker-icon.png',
  shadowUrl:     'https://unpkg.com/leaflet/dist/images/marker-shadow.png'
})

const css = `
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=Inter:wght@300;400;500;600&display=swap');

  .geo-root {
    --white:      #ffffff;
    --off:        #f9f9f8;
    --border:     #ebebea;
    --border-md:  #d4d4d0;
    --ink:        #111110;
    --ink-2:      #3a3a38;
    --ink-3:      #737370;
    --ink-4:      #b0b0ac;
    --teal:       #00a67e;
    --teal-dk:    #007a5e;
    --teal-bg:    #e6f7f2;
    --teal-bd:    #b3e8d8;
    --indigo:     #4f46e5;
    --indigo-bg:  #eef0fd;
    --indigo-bd:  #c7c3f7;
    --indigo-dk:  #3730a3;
    --amber:      #d97706;
    --amber-bg:   #fffbeb;
    --amber-bd:   #fde68a;
    --red:        #dc2626;
    --red-bg:     #fef2f2;
    --red-bd:     #fecaca;
    --green:      #16a34a;
    --green-bg:   #f0fdf4;
    --green-bd:   #bbf7d0;
    font-family: 'Inter', system-ui, sans-serif;
    color: var(--ink);
    display: flex;
    flex-direction: column;
    gap: 24px;
  }

  /* ── HEADER ── */
  .geo-header {
    display: flex; align-items: center; gap: 16px;
    padding-bottom: 24px; border-bottom: 1.5px solid var(--border);
  }
  .geo-header-icon {
    width: 52px; height: 52px; border-radius: 14px;
    background: var(--ink); display: flex; align-items: center;
    justify-content: center; color: var(--teal); flex-shrink: 0;
  }
  .geo-title {
    font-family: 'Syne', sans-serif; font-weight: 800; font-size: 28px;
    color: var(--ink); letter-spacing: -.02em; line-height: 1.1;
  }
  .geo-subtitle { font-size: 13px; color: var(--ink-3); margin-top: 4px; }

  /* ── STATUS BAR ── */
  .geo-status {
    display: flex; align-items: center; gap: 12px;
    padding: 14px 20px; border-radius: 14px; font-size: 13.5px; font-weight: 600;
    border: 1.5px solid;
  }
  .geo-status.ok      { background: var(--teal-bg);  border-color: var(--teal-bd);  color: var(--teal-dk); }
  .geo-status.error   { background: var(--red-bg);   border-color: var(--red-bd);   color: var(--red); }
  .geo-status.warning { background: var(--amber-bg); border-color: var(--amber-bd); color: var(--amber); }
  .geo-status.loading { background: var(--indigo-bg);border-color: var(--indigo-bd);color: var(--indigo); }
  .geo-status-dot {
    width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0;
    animation: geo-blink 2s infinite;
  }
  .ok .geo-status-dot    { background: var(--teal); }
  .error .geo-status-dot { background: var(--red); }
  .warning .geo-status-dot { background: var(--amber); }
  .loading .geo-status-dot { background: var(--indigo); }
  @keyframes geo-blink { 0%,100%{opacity:1} 50%{opacity:.3} }

  /* ── GRID PRINCIPAL ── */
  .geo-grid { display: grid; grid-template-columns: 1fr 280px; gap: 20px; }

  /* ── MAPA ── */
  .geo-map-wrap {
    background: var(--white); border: 1.5px solid var(--border);
    border-radius: 20px; overflow: hidden;
  }
  .geo-map-header {
    display: flex; align-items: center; justify-content: space-between;
    padding: 18px 22px; border-bottom: 1px solid var(--border);
  }
  .geo-map-title {
    font-family: 'Syne', sans-serif; font-weight: 700; font-size: 14px;
    color: var(--ink); display: flex; align-items: center; gap: 8px;
  }
  .geo-map-title-icon {
    width: 28px; height: 28px; border-radius: 8px;
    background: var(--indigo-bg); border: 1px solid var(--indigo-bd);
    display: flex; align-items: center; justify-content: center; color: var(--indigo);
  }
  .geo-map-container { height: 380px; }
  .geo-map-placeholder {
    height: 380px; display: flex; flex-direction: column;
    align-items: center; justify-content: center; gap: 12px;
    background: var(--off); color: var(--ink-4); font-size: 13px;
  }
  .geo-map-placeholder-icon {
    width: 52px; height: 52px; border-radius: 14px;
    background: var(--border); display: flex; align-items: center; justify-content: center;
    color: var(--ink-4);
  }

  /* ── BTN ACTUALIZAR ── */
  .geo-btn-refresh {
    display: flex; align-items: center; gap: 7px;
    padding: 8px 16px; border-radius: 10px; border: 1.5px solid var(--border);
    background: var(--white); font-family: 'Inter', sans-serif;
    font-size: 12.5px; font-weight: 600; color: var(--ink-2);
    cursor: pointer; transition: all .15s;
  }
  .geo-btn-refresh:hover { background: var(--off); border-color: var(--border-md); color: var(--ink); }
  .geo-btn-refresh:disabled { opacity: .45; cursor: not-allowed; }
  .geo-spin { animation: geo-spin .7s linear infinite; }
  @keyframes geo-spin { to { transform: rotate(360deg); } }

  /* ── SIDEBAR CARDS ── */
  .geo-card {
    background: var(--white); border: 1.5px solid var(--border);
    border-radius: 16px; padding: 18px; display: flex; flex-direction: column; gap: 12px;
  }
  .geo-card + .geo-card { margin-top: 14px; }
  .geo-card-title {
    font-family: 'Syne', sans-serif; font-weight: 700; font-size: 13px;
    color: var(--ink); display: flex; align-items: center; gap: 8px; margin-bottom: 2px;
  }
  .geo-card-icon {
    width: 26px; height: 26px; border-radius: 7px;
    display: flex; align-items: center; justify-content: center;
  }
  .geo-card-icon.teal   { background: var(--teal-bg);   color: var(--teal); }
  .geo-card-icon.indigo { background: var(--indigo-bg); color: var(--indigo); }
  .geo-card-icon.green  { background: var(--green-bg);  color: var(--green); }

  .geo-row {
    display: flex; justify-content: space-between; align-items: center;
    padding: 9px 12px; background: var(--off); border-radius: 9px; font-size: 12.5px;
  }
  .geo-row-k { color: var(--ink-3); }
  .geo-row-v { font-weight: 600; color: var(--ink); font-family: 'Syne', sans-serif; font-size: 13px; }
  .geo-row-v.teal  { color: var(--teal-dk); }
  .geo-row-v.green { color: var(--green); }
  .geo-row-v.red   { color: var(--red); }
  .geo-row-v.mono  { font-family: monospace; font-size: 11px; }

  /* ── DISTANCIA BIG ── */
  .geo-dist-card {
    background: var(--ink); border-radius: 16px; padding: 18px;
  }
  .geo-dist-lbl {
    font-size: 11px; font-weight: 600; letter-spacing: .08em;
    text-transform: uppercase; color: rgba(255,255,255,.35); margin-bottom: 10px;
    display: flex; align-items: center; gap: 6px;
  }
  .geo-dist-num {
    font-family: 'Syne', sans-serif; font-weight: 800; font-size: 38px;
    color: #fff; letter-spacing: -.03em; line-height: 1;
  }
  .geo-dist-unit { font-size: 16px; color: var(--teal); font-weight: 700; }
  .geo-dist-hint { font-size: 11.5px; color: rgba(255,255,255,.3); margin-top: 8px; }
  .geo-dist-bar-track {
    height: 4px; background: rgba(255,255,255,.1); border-radius: 99px;
    overflow: hidden; margin-top: 14px;
  }
  .geo-dist-bar-fill {
    height: 100%; border-radius: 99px;
    transition: width 1s cubic-bezier(.22,.68,0,1.2);
  }

  /* ── ACCIONES ── */
  .geo-actions { display: flex; gap: 12px; }
  .geo-btn-save {
    flex: 1; display: flex; align-items: center; justify-content: center; gap: 8px;
    padding: 13px; border-radius: 12px; border: none;
    background: var(--teal); color: #fff;
    font-family: 'Syne', sans-serif; font-size: 14px; font-weight: 700;
    cursor: pointer; transition: all .15s; letter-spacing: -.01em;
  }
  .geo-btn-save:hover:not(:disabled) { background: var(--teal-dk); }
  .geo-btn-save:disabled { opacity: .45; cursor: not-allowed; }

  /* ── SHIELD ── */
  .geo-shield {
    display: flex; align-items: center; gap: 10px;
    padding: 12px 16px; border-radius: 12px;
    background: var(--green-bg); border: 1.5px solid var(--green-bd);
    font-size: 12.5px; font-weight: 600; color: var(--green);
  }

  /* ── ALERTA FUERA DE RANGO ── */
  .geo-alert {
    display: flex; align-items: flex-start; gap: 12px;
    padding: 14px 18px; border-radius: 14px;
    background: var(--amber-bg); border: 1.5px solid var(--amber-bd);
    font-size: 13px; color: var(--amber); line-height: 1.55;
  }
  .geo-alert-icon { flex-shrink: 0; margin-top: 1px; }

  @media (max-width: 820px) {
    .geo-grid { grid-template-columns: 1fr; }
    .geo-title { font-size: 22px; }
  }
`

export default function Geolocalizacion({ usuario }) {
  const [ubicacion,   setUbicacion]   = useState(null)
  const [medidor,     setMedidor]     = useState(null)
  const [distancia,   setDistancia]   = useState(null)
  const [estado,      setEstado]      = useState('loading')
  const [mensaje,     setMensaje]     = useState('Obteniendo ubicación…')
  const [cargando,    setCargando]    = useState(false)
  const [guardando,   setGuardando]   = useState(false)
  const [guardadoOk,  setGuardadoOk]  = useState(false)

  useEffect(() => {
    if (usuario) {
      obtenerMedidor()
      obtenerUbicacion()
    }
  }, [usuario])

  const obtenerMedidor = async () => {
    const { data } = await supabase
      .from('medidores').select('*').eq('id_usuario', usuario.id).single()
    setMedidor(data)
  }

  const obtenerUbicacion = () => {
    setCargando(true)
    setEstado('loading')
    setMensaje('Obteniendo ubicación…')

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const userLoc = { lat: pos.coords.latitude, lng: pos.coords.longitude }
        setUbicacion(userLoc)
        setCargando(false)

        if (medidor?.latitud && medidor?.longitud) {
          const dist = calcularDistancia(userLoc.lat, userLoc.lng, medidor.latitud, medidor.longitud)
          setDistancia(dist)
          if (dist <= 0.1) {
            setEstado('ok')
            setMensaje('Ubicación válida · Estás dentro del rango permitido')
          } else {
            setEstado('error')
            setMensaje(`Fuera del rango · ${(dist * 1000).toFixed(0)} m del medidor`)
          }
        } else {
          setEstado('warning')
          setMensaje('Medidor sin ubicación registrada')
          setCargando(false)
        }
      },
      () => {
        setEstado('error')
        setMensaje('No se pudo obtener la ubicación. Verificá los permisos.')
        setCargando(false)
      }
    )
  }

  const calcularDistancia = (lat1, lon1, lat2, lon2) => {
    const R = 6371
    const dLat = (lat2 - lat1) * Math.PI / 180
    const dLon = (lon2 - lon1) * Math.PI / 180
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) ** 2
    return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)))
  }

  const guardarUbicacion = async () => {
    if (!ubicacion || !medidor) return
    setGuardando(true)
    await supabase.from('medidores')
      .update({ latitud: ubicacion.lat, longitud: ubicacion.lng })
      .eq('id', medidor.id)
    setGuardando(false)
    setGuardadoOk(true)
    setTimeout(() => setGuardadoOk(false), 3000)
    obtenerMedidor()
  }

  // Porcentaje para barra (100m = límite)
  const distMetros = distancia ? distancia * 1000 : 0
  const pctBarra   = distancia ? Math.min((distMetros / 100) * 100, 100) : 0
  const colorBarra = estado === 'ok' ? 'var(--teal)' : estado === 'error' ? 'var(--red)' : 'var(--amber)'

  const StatusIcon = estado === 'ok'
    ? <CheckCircle2 size={18} />
    : estado === 'loading'
    ? <Loader2 size={18} className="geo-spin" />
    : <AlertTriangle size={18} />

  return (
    <div className="geo-root">
      <style>{css}</style>

      {/* HEADER */}
      <div className="geo-header">
        <div className="geo-header-icon"><MapPin size={22} /></div>
        <div>
          <div className="geo-title">Mi Ubicación</div>
          <div className="geo-subtitle">
            Validación de proximidad al medidor · Sistema antifraude activo
          </div>
        </div>
      </div>

      {/* STATUS */}
      <div className={`geo-status ${estado}`}>
        <div className="geo-status-dot" />
        {StatusIcon}
        {mensaje}
      </div>

      {/* GRID */}
      <div className="geo-grid">

        {/* MAPA */}
        <div className="geo-map-wrap">
          <div className="geo-map-header">
            <div className="geo-map-title">
              <div className="geo-map-title-icon"><Navigation size={13} /></div>
              Mapa interactivo
            </div>
            <button
              className="geo-btn-refresh"
              onClick={obtenerUbicacion}
              disabled={cargando}
            >
              <RefreshCw size={13} className={cargando ? 'geo-spin' : ''} />
              Actualizar
            </button>
          </div>

          {ubicacion ? (
            <div className="geo-map-container">
              <MapContainer
                center={[ubicacion.lat, ubicacion.lng]}
                zoom={16}
                style={{ height: '380px', width: '100%' }}
              >
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

                <Marker position={[ubicacion.lat, ubicacion.lng]}>
                  <Popup>📍 Tu ubicación actual</Popup>
                </Marker>

                {medidor?.latitud && (
                  <>
                    <Marker position={[medidor.latitud, medidor.longitud]}>
                      <Popup>🏠 Ubicación del medidor</Popup>
                    </Marker>
                    <Circle
                      center={[medidor.latitud, medidor.longitud]}
                      radius={100}
                      pathOptions={{ color: '#00a67e', fillColor: '#00a67e', fillOpacity: 0.08 }}
                    />
                    <Polyline
                      positions={[[ubicacion.lat, ubicacion.lng], [medidor.latitud, medidor.longitud]]}
                      pathOptions={{ color: '#4f46e5', weight: 2, dashArray: '6 4' }}
                    />
                  </>
                )}
              </MapContainer>
            </div>
          ) : (
            <div className="geo-map-placeholder">
              <div className="geo-map-placeholder-icon">
                <MapPin size={22} />
              </div>
              <span>{cargando ? 'Obteniendo ubicación…' : 'Ubicación no disponible'}</span>
            </div>
          )}
        </div>

        {/* SIDEBAR */}
        <div>

          {/* DISTANCIA */}
          <div className="geo-dist-card">
            <div className="geo-dist-lbl">
              <Ruler size={12} /> Distancia al medidor
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
              <span className="geo-dist-num">
                {distancia ? (distMetros).toFixed(0) : '—'}
              </span>
              <span className="geo-dist-unit">m</span>
            </div>
            <div className="geo-dist-hint">Límite permitido: 100 m</div>
            <div className="geo-dist-bar-track">
              <div
                className="geo-dist-bar-fill"
                style={{ width: `${pctBarra}%`, background: colorBarra }}
              />
            </div>
          </div>

          {/* DATOS USUARIO */}
          <div className="geo-card" style={{ marginTop: 14 }}>
            <div className="geo-card-title">
              <div className="geo-card-icon teal"><Navigation size={13} /></div>
              Tu posición
            </div>
            <div className="geo-row">
              <span className="geo-row-k">Latitud</span>
              <span className="geo-row-v mono">{ubicacion ? ubicacion.lat.toFixed(6) : '—'}</span>
            </div>
            <div className="geo-row">
              <span className="geo-row-k">Longitud</span>
              <span className="geo-row-v mono">{ubicacion ? ubicacion.lng.toFixed(6) : '—'}</span>
            </div>
          </div>

          {/* DATOS MEDIDOR */}
          <div className="geo-card">
            <div className="geo-card-title">
              <div className="geo-card-icon indigo"><Home size={13} /></div>
              Medidor registrado
            </div>
            <div className="geo-row">
              <span className="geo-row-k">Número</span>
              <span className="geo-row-v mono">{medidor?.numero_medidor || '—'}</span>
            </div>
            <div className="geo-row">
              <span className="geo-row-k">Dirección</span>
              <span className="geo-row-v" style={{ fontSize: 11, textAlign: 'right', maxWidth: 130 }}>
                {medidor?.direccion || 'No registrada'}
              </span>
            </div>
            <div className="geo-row">
              <span className="geo-row-k">Estado</span>
              <span className={`geo-row-v ${estado === 'ok' ? 'green' : estado === 'error' ? 'red' : 'teal'}`}>
                {estado === 'ok' ? 'En rango ✓' : estado === 'error' ? 'Fuera de rango' : '—'}
              </span>
            </div>
          </div>

          {/* SHIELD */}
          <div className="geo-shield" style={{ marginTop: 14 }}>
            <ShieldCheck size={16} />
            Sistema antifraude activo
          </div>

        </div>
      </div>

      {/* ACCIONES */}
      <div className="geo-actions">
        <button
          className="geo-btn-save"
          onClick={guardarUbicacion}
          disabled={!ubicacion || guardando}
        >
          {guardando
            ? <><Loader2 size={16} className="geo-spin" /> Guardando…</>
            : guardadoOk
            ? <><CheckCircle2 size={16} /> Guardado</>
            : <><Save size={16} /> Guardar ubicación del medidor</>
          }
        </button>
      </div>

      {/* ALERTA FUERA DE RANGO */}
      {estado === 'error' && distancia && (
        <div className="geo-alert">
          <AlertTriangle size={16} className="geo-alert-icon" />
          <span>
            Estás a <strong>{distMetros.toFixed(0)} metros</strong> del medidor registrado.
            Debés estar a menos de 100 m para validar lecturas y acciones en el sistema.
          </span>
        </div>
      )}

      {/* ALERTA SIN MEDIDOR */}
      {estado === 'warning' && (
        <div className="geo-alert">
          <Info size={16} className="geo-alert-icon" />
          <span>
            Tu medidor no tiene ubicación registrada. Presioná <strong>"Guardar ubicación"</strong> para registrar tu posición actual como la ubicación del medidor.
          </span>
        </div>
      )}

    </div>
  )
}