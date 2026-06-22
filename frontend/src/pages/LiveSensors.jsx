import { useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  LineChart, Line, AreaChart, Area, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import { Activity, RefreshCw, Thermometer, Wind, Gauge, Droplets, Cpu, Users, FileCheck, AlertTriangle } from 'lucide-react'
import { usePolling } from '../hooks/usePolling'
import { SensorCard, LoadingSpinner, SectionHeader } from '../components/ui/Cards'
import { RISK_COLORS } from '../lib/utils'

function ChartCard({ title, children }) {
  return (
    <div className="glass-card p-4">
      <h3 className="text-sm font-semibold text-slate-300 mb-3">{title}</h3>
      {children}
    </div>
  )
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="glass-card p-3 text-xs">
      <p className="text-slate-400 mb-1">{label}</p>
      {payload.map(p => (
        <p key={p.name} style={{ color: p.color }} className="font-semibold">
          {p.name}: {Number(p.value).toFixed(1)}
        </p>
      ))}
    </div>
  )
}

export default function LiveSensors() {
  const [selectedZone, setSelectedZone] = useState('Zone A - Chemical Plant')
  const { data: sensors, loading: sensorsLoading, refetch } = usePolling('/sensors/latest', 3000)
  const { data: history, loading: histLoading } = usePolling(
    `/sensors/history?zone=${encodeURIComponent(selectedZone)}&minutes=60&limit=60`,
    5000
  )

  const chartData = useMemo(() => {
    if (!history?.data) return []
    return [...history.data].reverse().map(r => ({
      time: new Date(r.timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      temperature: r.temperature,
      gas: r.gas_level,
      pressure: r.pressure,
      humidity: r.humidity,
      machineHealth: r.machine_health,
      risk: r.risk_score,
    }))
  }, [history])

  const zoneData = sensors?.find(s => s.zone === selectedZone)
  const zones = sensors?.map(s => s.zone) || []

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Live Sensors</h1>
          <p className="text-sm text-slate-500 mt-0.5">Real-time IoT data across all plant zones</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-xs text-emerald-400">
            <div className="pulse-dot green" />
            <span>Auto-refreshing every 3s</span>
          </div>
          <button onClick={refetch} className="btn-ghost text-xs">
            <RefreshCw size={13} /> Refresh
          </button>
        </div>
      </div>

      {/* Zone selector */}
      <div className="flex gap-2 flex-wrap">
        {zones.map(zone => (
          <button
            key={zone}
            onClick={() => setSelectedZone(zone)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              selectedZone === zone
                ? 'bg-blue-600 text-white'
                : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white'
            }`}
          >
            {zone}
          </button>
        ))}
      </div>

      {/* Zone Sensor Cards */}
      {sensorsLoading ? (
        <LoadingSpinner text="Loading sensor data..." />
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {sensors?.map((s, i) => (
            <SensorCard
              key={i}
              zone={s.zone}
              data={s}
              onClick={() => setSelectedZone(s.zone)}
            />
          ))}
        </div>
      )}

      {/* Detailed Charts for selected zone */}
      <div>
        <SectionHeader
          title={`Detailed Analytics — ${selectedZone}`}
          subtitle="Last 60 minutes of historical data"
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <ChartCard title="Temperature & Gas Level">
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.06)" />
                <XAxis dataKey="time" tick={{ fill: '#64748b', fontSize: 10 }} interval="preserveStartEnd" />
                <YAxis tick={{ fill: '#64748b', fontSize: 10 }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 11, color: '#94a3b8' }} />
                <Line type="monotone" dataKey="temperature" stroke="#f97316" strokeWidth={2} name="Temp (°C)" dot={false} />
                <Line type="monotone" dataKey="gas" stroke="#ef4444" strokeWidth={2} name="Gas (%)" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="Pressure & Humidity">
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.06)" />
                <XAxis dataKey="time" tick={{ fill: '#64748b', fontSize: 10 }} interval="preserveStartEnd" />
                <YAxis tick={{ fill: '#64748b', fontSize: 10 }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 11, color: '#94a3b8' }} />
                <Line type="monotone" dataKey="pressure" stroke="#3b82f6" strokeWidth={2} name="Pressure (bar)" dot={false} />
                <Line type="monotone" dataKey="humidity" stroke="#06b6d4" strokeWidth={2} name="Humidity (%)" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="Machine Health">
            <ResponsiveContainer width="100%" height={180}>
              <AreaChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="mhGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.06)" />
                <XAxis dataKey="time" tick={{ fill: '#64748b', fontSize: 10 }} interval="preserveStartEnd" />
                <YAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 10 }} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="machineHealth" stroke="#8b5cf6" fill="url(#mhGrad)" strokeWidth={2} name="Machine Health (%)" dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="Risk Score">
            <ResponsiveContainer width="100%" height={180}>
              <AreaChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="riskGrad2" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.06)" />
                <XAxis dataKey="time" tick={{ fill: '#64748b', fontSize: 10 }} interval="preserveStartEnd" />
                <YAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 10 }} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="risk" stroke="#2563eb" fill="url(#riskGrad2)" strokeWidth={2} name="Risk Score" dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>
      </div>

      {/* Live Reading Snapshot */}
      {zoneData && (
        <motion.div
          className="glass-card p-5"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <SectionHeader title={`Live Snapshot — ${selectedZone}`} />
          <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
            {[
              { icon: Thermometer, label: 'Temperature', value: `${zoneData.temperature?.toFixed(1)}°C`, color: 'text-orange-400', warn: zoneData.temperature > 110 },
              { icon: Wind, label: 'Gas Level', value: `${zoneData.gas_level?.toFixed(1)}%`, color: 'text-red-400', warn: zoneData.gas_level > 50 },
              { icon: Gauge, label: 'Pressure', value: `${zoneData.pressure?.toFixed(1)} bar`, color: 'text-blue-400', warn: zoneData.pressure > 20 },
              { icon: Droplets, label: 'Humidity', value: `${zoneData.humidity?.toFixed(1)}%`, color: 'text-cyan-400' },
              { icon: Cpu, label: 'Machine Health', value: `${zoneData.machine_health?.toFixed(1)}%`, color: 'text-purple-400', warn: zoneData.machine_health < 50 },
              { icon: Users, label: 'Workers', value: zoneData.worker_count, color: 'text-indigo-400' },
            ].map(({ icon: Icon, label, value, color, warn }) => (
              <div key={label} className="bg-slate-800/50 rounded-xl p-3 text-center">
                <Icon size={18} className={`${warn ? 'text-orange-400' : color} mx-auto mb-1`} />
                <p className={`text-lg font-bold ${warn ? 'text-orange-400' : 'text-white'}`}>{value}</p>
                <p className="text-xs text-slate-500">{label}</p>
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center gap-2">
            <span className="text-xs text-slate-500">Permit Status:</span>
            <span className={`badge text-xs ${zoneData.permit_status === 'ACTIVE' ? 'risk-low' : zoneData.permit_status === 'EXPIRED' ? 'risk-critical' : 'risk-medium'}`}>
              {zoneData.permit_status}
            </span>
          </div>
        </motion.div>
      )}
    </div>
  )
}
