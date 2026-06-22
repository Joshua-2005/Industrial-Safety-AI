import { useState, useEffect } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet'
import { motion } from 'framer-motion'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { usePolling, useFetch } from '../hooks/usePolling'
import { RiskBadge } from '../components/ui/Cards'
import { RISK_COLORS } from '../lib/utils'

// Fix Leaflet default icon issue in Vite
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

// Custom colored icons
const createIcon = (color, emoji) => L.divIcon({
  html: `<div style="
    background: ${color};
    width: 32px; height: 32px;
    border-radius: 50% 50% 50% 0;
    transform: rotate(-45deg);
    border: 2px solid rgba(255,255,255,0.4);
    display: flex; align-items: center; justify-content: center;
    box-shadow: 0 2px 8px rgba(0,0,0,0.5);
  "><span style="transform: rotate(45deg); font-size: 14px;">${emoji}</span></div>`,
  className: '',
  iconSize: [32, 32],
  iconAnchor: [16, 32],
  popupAnchor: [0, -34],
})

const WORKER_ICON = createIcon('#2563eb', '👷')
const MACHINE_ICON = createIcon('#8b5cf6', '⚙️')

// Danger zones configuration
const DANGER_ZONES = [
  { center: [28.613, 77.208], radius: 120, type: 'fire', label: 'Fire Risk Zone', color: 'rgba(239,68,68,0.3)' },
  { center: [28.615, 77.211], radius: 80, type: 'gas', label: 'Gas Hazard Zone', color: 'rgba(245,158,11,0.3)' },
  { center: [28.611, 77.206], radius: 100, type: 'chemical', label: 'Chemical Zone', color: 'rgba(168,85,247,0.3)' },
]

export default function PlantHeatmap() {
  const { data: workers } = usePolling('/workers', 10000)
  const { data: machines } = useFetch('/machines')
  const { data: sensors } = usePolling('/sensors/latest', 4000)
  const [selected, setSelected] = useState(null)

  const center = [28.6139, 77.209]

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Plant Heatmap</h1>
          <p className="text-sm text-slate-500 mt-0.5">Live facility map with workers, machines, and risk zones</p>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-400">
          <span className="flex items-center gap-1"><span className="text-blue-400">👷</span> Workers</span>
          <span className="flex items-center gap-1"><span className="text-purple-400">⚙️</span> Machines</span>
          <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 rounded-full bg-red-500/50" /> Danger</span>
        </div>
      </div>

      {/* Zone Status Pills */}
      {sensors && (
        <div className="flex gap-2 flex-wrap">
          {sensors.map((s, i) => {
            const color = RISK_COLORS[s.risk_level] || RISK_COLORS.LOW
            return (
              <div
                key={i}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border"
                style={{ color: color.text, background: color.bg, borderColor: color.border }}
              >
                <div className="pulse-dot" style={{ background: color.text, boxShadow: `0 0 0 0 ${color.text}` }} />
                {s.zone} — Risk: {s.risk_score?.toFixed(0)}
              </div>
            )
          })}
        </div>
      )}

      {/* Map */}
      <div className="glass-card overflow-hidden" style={{ height: '520px' }}>
        <MapContainer
          center={center}
          zoom={16}
          style={{ width: '100%', height: '100%' }}
          zoomControl={true}
        >
          <TileLayer
            attribution='&copy; OpenStreetMap'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            className="map-tiles"
          />

          {/* Danger Zones */}
          {DANGER_ZONES.map((zone, i) => (
            <Circle
              key={i}
              center={zone.center}
              radius={zone.radius}
              pathOptions={{
                color: zone.color.replace('0.3', '0.8'),
                fillColor: zone.color,
                fillOpacity: 0.35,
                weight: 2,
                dashArray: '6 4',
              }}
            >
              <Popup>
                <div className="p-1">
                  <p className="font-bold text-red-400">{zone.label}</p>
                  <p className="text-xs text-slate-400">Restricted Area — PPE Required</p>
                </div>
              </Popup>
            </Circle>
          ))}

          {/* Worker Markers */}
          {workers?.data?.map(worker => worker.latitude && (
            <Marker
              key={`w-${worker.id}`}
              position={[worker.latitude, worker.longitude]}
              icon={WORKER_ICON}
              eventHandlers={{ click: () => setSelected({ type: 'worker', data: worker }) }}
            >
              <Popup>
                <div className="p-2 min-w-[180px]">
                  <p className="font-bold text-white text-sm">{worker.name}</p>
                  <p className="text-xs text-slate-400">{worker.role}</p>
                  <p className="text-xs text-slate-400">{worker.zone}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <span className={`badge text-xs ${worker.status === 'ACTIVE' ? 'risk-low' : 'risk-medium'}`}>
                      {worker.status}
                    </span>
                    <span className="text-xs text-slate-400">Safety: {worker.safety_score}%</span>
                  </div>
                </div>
              </Popup>
            </Marker>
          ))}

          {/* Machine Markers */}
          {machines?.data?.map(machine => machine.latitude && (
            <Marker
              key={`m-${machine.id}`}
              position={[machine.latitude, machine.longitude]}
              icon={MACHINE_ICON}
              eventHandlers={{ click: () => setSelected({ type: 'machine', data: machine }) }}
            >
              <Popup>
                <div className="p-2 min-w-[180px]">
                  <p className="font-bold text-white text-sm">{machine.name}</p>
                  <p className="text-xs text-slate-400">ID: {machine.machine_id}</p>
                  <p className="text-xs text-slate-400">{machine.zone}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <span className={`badge text-xs ${
                      machine.status === 'OPERATIONAL' ? 'risk-low' :
                      machine.status === 'MAINTENANCE' ? 'risk-medium' : 'risk-high'
                    }`}>{machine.status}</span>
                    <span className="text-xs text-slate-400">Health: {machine.health_score?.toFixed(0)}%</span>
                  </div>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>

      {/* Selected Item Detail */}
      {selected && (
        <motion.div
          className="glass-card p-5"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs text-slate-500 uppercase tracking-widest mb-1">
                {selected.type === 'worker' ? 'Worker Details' : 'Machine Details'}
              </p>
              <h3 className="text-lg font-bold text-white">{selected.data.name}</h3>
            </div>
            <button
              onClick={() => setSelected(null)}
              className="text-slate-500 hover:text-white text-sm"
            >✕</button>
          </div>
          {selected.type === 'worker' && (
            <div className="grid grid-cols-3 gap-3 mt-4">
              <div className="bg-slate-800/50 rounded-lg p-3">
                <p className="text-xs text-slate-500">Department</p>
                <p className="text-sm text-white font-medium">{selected.data.department}</p>
              </div>
              <div className="bg-slate-800/50 rounded-lg p-3">
                <p className="text-xs text-slate-500">Zone</p>
                <p className="text-sm text-white font-medium">{selected.data.zone}</p>
              </div>
              <div className="bg-slate-800/50 rounded-lg p-3">
                <p className="text-xs text-slate-500">Safety Score</p>
                <p className="text-sm text-white font-medium">{selected.data.safety_score}%</p>
              </div>
            </div>
          )}
          {selected.type === 'machine' && (
            <div className="grid grid-cols-3 gap-3 mt-4">
              <div className="bg-slate-800/50 rounded-lg p-3">
                <p className="text-xs text-slate-500">Status</p>
                <p className="text-sm text-white font-medium">{selected.data.status}</p>
              </div>
              <div className="bg-slate-800/50 rounded-lg p-3">
                <p className="text-xs text-slate-500">Health Score</p>
                <p className="text-sm text-white font-medium">{selected.data.health_score?.toFixed(1)}%</p>
              </div>
              <div className="bg-slate-800/50 rounded-lg p-3">
                <p className="text-xs text-slate-500">Zone</p>
                <p className="text-sm text-white font-medium">{selected.data.zone}</p>
              </div>
            </div>
          )}
          <p className="text-xs text-slate-500 mt-3 bg-blue-950/30 border border-blue-800/20 rounded-lg p-3">
            🤖 <span className="text-blue-300 font-medium">AI Recommendation:</span> Ensure all personnel in vicinity are wearing required PPE. Conduct hourly safety checks in this zone.
          </p>
        </motion.div>
      )}
    </div>
  )
}
