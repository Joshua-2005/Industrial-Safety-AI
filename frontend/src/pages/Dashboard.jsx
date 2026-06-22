import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Thermometer, Wind, Gauge, Droplets, Cpu, Users, FileCheck,
  AlertTriangle, TrendingUp, Activity, ShieldCheck, ArrowRight,
  BarChart2, Zap
} from 'lucide-react'
import {
  LineChart, Line, AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell
} from 'recharts'

import { usePolling, useFetch } from '../hooks/usePolling'
import { StatCard, SensorCard, RiskBadge, LoadingSpinner, SectionHeader } from '../components/ui/Cards'
import { RISK_COLORS, formatDate } from '../lib/utils'

const CONTAINER = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.05 } } }
const ITEM = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } }

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="glass-card p-3 text-xs">
      <p className="text-slate-400 mb-1">{label}</p>
      {payload.map(p => (
        <p key={p.name} style={{ color: p.color }} className="font-semibold">
          {p.name}: {typeof p.value === 'number' ? p.value.toFixed(1) : p.value}
        </p>
      ))}
    </div>
  )
}

export default function Dashboard() {
  const { data: sensors, loading: sensorsLoading } = usePolling('/sensors/latest', 3500)
  const { data: stats, loading: statsLoading } = usePolling('/statistics', 8000)
  const { data: history } = usePolling('/sensors/history?minutes=60&limit=120', 10000)
  const { data: incidents } = useFetch('/incidents?limit=5')

  // Aggregate sensor averages from latest zones
  const aggregated = useMemo(() => {
    if (!sensors || !Array.isArray(sensors) || sensors.length === 0) return null
    const avg = (key) => sensors.reduce((s, r) => s + (r[key] || 0), 0) / sensors.length
    return {
      temperature: avg('temperature'),
      gas_level: avg('gas_level'),
      pressure: avg('pressure'),
      humidity: avg('humidity'),
      machine_health: avg('machine_health'),
      worker_count: sensors.reduce((s, r) => s + (r.worker_count || 0), 0),
      risk_score: avg('risk_score'),
    }
  }, [sensors])

  // Build chart data from history
  const chartData = useMemo(() => {
    if (!history?.data) return []
    const zoneA = history.data
      .filter(r => r.zone === 'Zone A - Chemical Plant')
      .slice(0, 20)
      .reverse()
    return zoneA.map(r => ({
      time: new Date(r.timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      temperature: r.temperature,
      gas: r.gas_level,
      risk: r.risk_score,
    }))
  }, [history])

  // Risk distribution pie
  const riskDist = useMemo(() => {
    if (!sensors) return []
    const counts = { LOW: 0, MEDIUM: 0, HIGH: 0, CRITICAL: 0 }
    sensors.forEach(s => { if (counts[s.risk_level] !== undefined) counts[s.risk_level]++ })
    return Object.entries(counts)
      .filter(([, v]) => v > 0)
      .map(([name, value]) => ({ name, value, color: RISK_COLORS[name]?.text || '#888' }))
  }, [sensors])

  if (sensorsLoading && statsLoading) {
    return <LoadingSpinner text="Loading dashboard data..." />
  }

  return (
    <motion.div variants={CONTAINER} initial="hidden" animate="show" className="space-y-6">
      {/* Page Header */}
      <motion.div variants={ITEM} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Safety Dashboard</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Real-time monitoring across {sensors?.length || 0} zones •{' '}
            <span className="text-emerald-400">Live</span>
          </p>
        </div>
        <Link to="/sensors" className="btn-ghost text-sm">
          <Activity size={14} /> Live Sensors <ArrowRight size={14} />
        </Link>
      </motion.div>

      {/* KPI Cards Row */}
      <motion.div variants={ITEM} className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          icon={Thermometer} label="Avg Temperature" color="orange"
          value={aggregated ? aggregated.temperature.toFixed(1) : '—'} unit="°C"
        />
        <StatCard
          icon={Wind} label="Avg Gas Level" color="red"
          value={aggregated ? aggregated.gas_level.toFixed(1) : '—'} unit="%"
        />
        <StatCard
          icon={Gauge} label="Avg Pressure" color="blue"
          value={aggregated ? aggregated.pressure.toFixed(1) : '—'} unit="bar"
        />
        <StatCard
          icon={Droplets} label="Avg Humidity" color="cyan"
          value={aggregated ? aggregated.humidity.toFixed(1) : '—'} unit="%"
        />
      </motion.div>

      {/* Stats Row */}
      <motion.div variants={ITEM} className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          icon={Cpu} label="Machine Health" color="purple"
          value={aggregated ? aggregated.machine_health.toFixed(1) : '—'} unit="%"
        />
        <StatCard
          icon={Users} label="Workers On-Site" color="indigo"
          value={stats?.total_workers ?? aggregated?.worker_count ?? '—'}
        />
        <StatCard
          icon={FileCheck} label="Active Permits" color="green"
          value={stats?.active_permits ?? '—'}
        />
        <StatCard
          icon={ShieldCheck} label="Safety Score" color="green"
          value={stats ? `${stats.safety_score}` : '—'} unit="%"
          sublabel={stats?.open_incidents > 0 ? `${stats.open_incidents} open incidents` : 'All clear'}
        />
      </motion.div>

      {/* Charts + Zone Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main chart */}
        <motion.div variants={ITEM} className="lg:col-span-2 chart-container">
          <SectionHeader
            title="Sensor Trends — Zone A"
            subtitle="Last 60 minutes"
          />
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="tempGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f97316" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gasGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.06)" />
              <XAxis dataKey="time" tick={{ fill: '#64748b', fontSize: 11 }} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="temperature" stroke="#f97316" fill="url(#tempGrad)" strokeWidth={2} name="Temp (°C)" dot={false} />
              <Area type="monotone" dataKey="gas" stroke="#ef4444" fill="url(#gasGrad)" strokeWidth={2} name="Gas (%)" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Risk Distribution Pie */}
        <motion.div variants={ITEM} className="chart-container flex flex-col">
          <SectionHeader title="Risk Distribution" subtitle="All zones" />
          <div className="flex-1 flex items-center justify-center">
            {riskDist.length > 0 ? (
              <div className="w-full">
                <ResponsiveContainer width="100%" height={140}>
                  <PieChart>
                    <Pie
                      data={riskDist}
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={65}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {riskDist.map((entry, i) => (
                        <Cell key={i} fill={entry.color} stroke="transparent" />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v, n) => [v, n]} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex flex-wrap gap-2 justify-center mt-2">
                  {riskDist.map(r => (
                    <div key={r.name} className="flex items-center gap-1 text-xs">
                      <div className="w-2 h-2 rounded-full" style={{ background: r.color }} />
                      <span className="text-slate-400">{r.name} ({r.value})</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-500">No data yet</p>
            )}
          </div>
        </motion.div>
      </div>

      {/* Risk Score Chart */}
      <motion.div variants={ITEM} className="chart-container">
        <SectionHeader title="Risk Score History — Zone A" subtitle="Live updates" />
        <ResponsiveContainer width="100%" height={120}>
          <AreaChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="riskGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#2563eb" stopOpacity={0.4} />
                <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.05)" />
            <XAxis dataKey="time" tick={{ fill: '#64748b', fontSize: 10 }} />
            <YAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 10 }} />
            <Tooltip content={<CustomTooltip />} />
            <Area type="monotone" dataKey="risk" stroke="#2563eb" fill="url(#riskGrad)" strokeWidth={2} name="Risk Score" dot={false} />
          </AreaChart>
        </ResponsiveContainer>
      </motion.div>

      {/* Zone Sensor Cards + Recent Incidents */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Zone Cards */}
        <motion.div variants={ITEM}>
          <SectionHeader
            title="Zone Status"
            subtitle="Live readings per zone"
            action={<Link to="/sensors" className="text-xs text-blue-400 hover:underline flex items-center gap-1">View all <ArrowRight size={12} /></Link>}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {sensors?.map((s, i) => (
              <SensorCard key={i} zone={s.zone} data={s} />
            ))}
            {(!sensors || sensors.length === 0) && (
              <p className="text-sm text-slate-500 col-span-2 py-8 text-center">
                Waiting for sensor data...
              </p>
            )}
          </div>
        </motion.div>

        {/* Recent Incidents */}
        <motion.div variants={ITEM}>
          <SectionHeader
            title="Recent Incidents"
            subtitle="Latest safety events"
            action={<Link to="/incidents" className="text-xs text-blue-400 hover:underline flex items-center gap-1">View all <ArrowRight size={12} /></Link>}
          />
          <div className="glass-card overflow-hidden">
            {incidents?.data?.length > 0 ? (
              <div className="divide-y divide-white/5">
                {incidents.data.map(inc => (
                  <div key={inc.id} className="px-4 py-3 hover:bg-white/[0.02] transition-colors">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-white font-medium truncate">{inc.title}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{formatDate(inc.timestamp)}</p>
                      </div>
                      <RiskBadge level={inc.severity} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-10 text-center text-sm text-slate-500">No incidents recorded</div>
            )}
          </div>

          {/* Incident summary stats */}
          {stats && (
            <div className="grid grid-cols-3 gap-2 mt-3">
              {[
                { label: 'Open', value: stats.open_incidents, color: 'text-yellow-400' },
                { label: 'Investigating', value: stats.total_incidents - stats.open_incidents - stats.resolved_incidents, color: 'text-blue-400' },
                { label: 'Resolved', value: stats.resolved_incidents, color: 'text-green-400' },
              ].map(s => (
                <div key={s.label} className="glass-card p-3 text-center">
                  <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
                  <p className="text-xs text-slate-500">{s.label}</p>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </div>

      {/* AI Recommendation Panel */}
      {sensors && sensors.length > 0 && (
        <motion.div variants={ITEM} className="glass-card p-5 border-blue-500/20">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center">
              <Zap size={14} className="text-white" />
            </div>
            <h3 className="font-bold text-white">AI Recommendations</h3>
            <span className="ml-auto text-xs text-slate-500">Based on live data</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {sensors.slice(0, 2).map((s, i) => (
              <div key={i} className="bg-blue-950/30 border border-blue-800/20 rounded-lg p-3">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-xs font-semibold text-blue-300 truncate">{s.zone}</p>
                  <RiskBadge level={s.risk_level} />
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {s.risk_level === 'CRITICAL'
                    ? '🚨 Immediate evacuation required. Alert emergency response.'
                    : s.risk_level === 'HIGH'
                    ? '⚠️ Alert supervisors. Inspect equipment and reduce occupancy.'
                    : s.risk_level === 'MEDIUM'
                    ? '📊 Monitor closely. Consider preventive maintenance.'
                    : '✅ Parameters normal. Maintain standard safety protocols.'}
                </p>
              </div>
            ))}
          </div>
          <div className="mt-3 flex justify-end">
            <Link to="/assistant" className="btn-primary text-xs">
              <MessageSquare size={12} /> Open AI Assistant
            </Link>
          </div>
        </motion.div>
      )}
    </motion.div>
  )
}

function MessageSquare({ size, className }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  )
}
