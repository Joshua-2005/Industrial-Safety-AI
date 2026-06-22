import { motion } from 'framer-motion'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { RISK_COLORS } from '../../lib/utils'

const ICON_BG = {
  blue: 'from-blue-600 to-blue-500',
  cyan: 'from-cyan-600 to-cyan-400',
  red: 'from-red-700 to-red-500',
  orange: 'from-orange-600 to-orange-400',
  green: 'from-green-700 to-green-500',
  purple: 'from-purple-700 to-purple-500',
  yellow: 'from-yellow-600 to-yellow-400',
  indigo: 'from-indigo-600 to-indigo-400',
}

export function StatCard({ icon: Icon, label, value, unit, trend, color = 'blue', sublabel }) {
  const gradient = ICON_BG[color] || ICON_BG.blue
  const TrendIcon = trend > 0 ? TrendingUp : trend < 0 ? TrendingDown : Minus
  const trendColor = trend > 0 ? 'text-emerald-400' : trend < 0 ? 'text-red-400' : 'text-slate-500'

  return (
    <motion.div
      className="stat-card"
      whileHover={{ y: -2 }}
      transition={{ duration: 0.2 }}
    >
      <div className="flex items-start justify-between">
        <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center shadow-lg`}>
          <Icon size={18} className="text-white" />
        </div>
        {trend !== undefined && (
          <div className={`flex items-center gap-1 text-xs font-medium ${trendColor}`}>
            <TrendIcon size={12} />
            <span>{Math.abs(trend)}%</span>
          </div>
        )}
      </div>
      <div className="mt-3">
        <p className="text-2xl font-bold text-white">
          {value ?? '—'}
          {unit && <span className="text-sm font-normal text-slate-400 ml-1">{unit}</span>}
        </p>
        <p className="text-xs font-medium text-slate-400 mt-0.5">{label}</p>
        {sublabel && <p className="text-xs text-slate-600 mt-0.5">{sublabel}</p>}
      </div>
    </motion.div>
  )
}

export function RiskBadge({ level }) {
  if (!level) return null
  const color = RISK_COLORS[level] || RISK_COLORS.LOW
  return (
    <span
      className="badge text-xs font-bold"
      style={{ color: color.text, background: color.bg, borderColor: color.border }}
    >
      {level}
    </span>
  )
}

export function SensorCard({ zone, data, onClick }) {
  if (!data) return <SensorCardSkeleton />
  const riskColor = RISK_COLORS[data.risk_level] || RISK_COLORS.LOW

  return (
    <motion.div
      className="glass-card glass-card-hover cursor-pointer p-4"
      onClick={onClick}
      whileHover={{ y: -2 }}
      style={{ borderColor: data.risk_level === 'CRITICAL' ? 'rgba(255,0,64,0.4)' : undefined }}
    >
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs font-semibold text-slate-400 truncate max-w-[60%]">{zone}</p>
        <span
          className="badge text-xs"
          style={{ color: riskColor.text, background: riskColor.bg, borderColor: riskColor.border }}
        >
          {data.risk_level}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 mb-3">
        <Metric label="Temp" value={`${data.temperature?.toFixed(1)}°C`} warn={data.temperature > 110} />
        <Metric label="Gas" value={`${data.gas_level?.toFixed(1)}%`} warn={data.gas_level > 50} />
        <Metric label="Pressure" value={`${data.pressure?.toFixed(1)} bar`} warn={data.pressure > 20} />
        <Metric label="Humidity" value={`${data.humidity?.toFixed(1)}%`} />
      </div>

      <div className="relative h-1.5 bg-slate-700 rounded-full overflow-hidden">
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full"
          style={{ background: riskColor.text }}
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(data.risk_score || 0, 100)}%` }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        />
      </div>
      <div className="flex justify-between mt-1">
        <span className="text-xs text-slate-500">Risk Score</span>
        <span className="text-xs font-bold" style={{ color: riskColor.text }}>
          {data.risk_score?.toFixed(1)}
        </span>
      </div>
    </motion.div>
  )
}

function Metric({ label, value, warn }) {
  return (
    <div className="bg-slate-800/50 rounded-lg p-2">
      <p className="text-xs text-slate-500">{label}</p>
      <p className={`text-sm font-semibold ${warn ? 'text-orange-400' : 'text-white'}`}>{value}</p>
    </div>
  )
}

function SensorCardSkeleton() {
  return (
    <div className="glass-card p-4 animate-pulse">
      <div className="h-3 bg-slate-700 rounded w-2/3 mb-3" />
      <div className="grid grid-cols-2 gap-2 mb-3">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-10 bg-slate-700 rounded-lg" />
        ))}
      </div>
      <div className="h-1.5 bg-slate-700 rounded-full" />
    </div>
  )
}

export function LoadingSpinner({ size = 24, text }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12">
      <div className="loading-spinner" style={{ width: size, height: size }} />
      {text && <p className="text-sm text-slate-500">{text}</p>}
    </div>
  )
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      {Icon && (
        <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center mb-4">
          <Icon size={32} className="text-slate-600" />
        </div>
      )}
      <h3 className="text-lg font-semibold text-slate-300 mb-2">{title}</h3>
      {description && <p className="text-sm text-slate-500 max-w-sm">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function SectionHeader({ title, subtitle, action }) {
  return (
    <div className="flex items-center justify-between mb-5">
      <div>
        <h2 className="text-lg font-bold text-white">{title}</h2>
        {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}
