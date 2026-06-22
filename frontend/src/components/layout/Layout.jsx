import { useState, useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Menu, Bell, ChevronRight, AlertOctagon, X } from 'lucide-react'
import Sidebar from './Sidebar'
import { usePolling } from '../../hooks/usePolling'
import { RISK_COLORS } from '../../lib/utils'

const PAGE_TITLES = {
  '/': 'Dashboard',
  '/sensors': 'Live Sensors',
  '/heatmap': 'Plant Heatmap',
  '/incidents': 'Incident Management',
  '/assistant': 'AI Safety Assistant',
  '/reports': 'Reports',
  '/settings': 'Settings',
}

export default function Layout() {
  const [collapsed, setCollapsed] = useState(false)
  const [showEmergency, setShowEmergency] = useState(false)
  const [emergencyData, setEmergencyData] = useState(null)
  const [dismissedIds, setDismissedIds] = useState(new Set())
  const location = useLocation()

  const { data: sensors } = usePolling('/sensors/latest', 4000)

  // Check for CRITICAL risk across any zone
  useEffect(() => {
    if (!sensors || !Array.isArray(sensors)) return
    const critical = sensors.find(
      s => s.risk_level === 'CRITICAL' && !dismissedIds.has(s.zone)
    )
    if (critical) {
      setEmergencyData(critical)
      setShowEmergency(true)
    }
  }, [sensors, dismissedIds])

  const dismissEmergency = () => {
    if (emergencyData) {
      setDismissedIds(prev => new Set([...prev, emergencyData.zone]))
    }
    setShowEmergency(false)
    setEmergencyData(null)
  }

  const title = PAGE_TITLES[location.pathname] || 'Industrial Safety'
  
  // Count active alerts
  const alertCount = sensors?.filter(s => s.risk_level === 'HIGH' || s.risk_level === 'CRITICAL').length || 0

  return (
    <div className="flex h-screen overflow-hidden bg-[#020817]">
      <Sidebar collapsed={collapsed} />

      <div className="flex flex-col flex-1 overflow-hidden">
        {/* Top Bar */}
        <header className="flex items-center justify-between px-6 py-3 border-b border-white/5 bg-navy-900/50 backdrop-blur shrink-0">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setCollapsed(c => !c)}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
            >
              <Menu size={18} />
            </button>
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <span>Industrial Safety AI</span>
              <ChevronRight size={14} />
              <span className="text-white font-medium">{title}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Sensor status summary */}
            {sensors && sensors.length > 0 && (
              <div className="hidden md:flex items-center gap-2">
                {['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].map(level => {
                  const count = sensors.filter(s => s.risk_level === level).length
                  if (!count) return null
                  const color = RISK_COLORS[level]
                  return (
                    <div
                      key={level}
                      className="flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold badge"
                      style={{ color: color.text, background: color.bg, borderColor: color.border }}
                    >
                      {count} {level}
                    </div>
                  )
                })}
              </div>
            )}

            {/* Alerts bell */}
            <button
              className="relative p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
            >
              <Bell size={18} />
              {alertCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full text-white text-xs flex items-center justify-center font-bold">
                  {alertCount}
                </span>
              )}
            </button>

            {/* User avatar */}
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center text-xs font-bold text-white">
              SO
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto bg-grid-pattern">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="min-h-full p-6"
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Emergency Modal */}
      <AnimatePresence>
        {showEmergency && emergencyData && (
          <motion.div
            className="emergency-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="emergency-card"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              transition={{ type: 'spring', damping: 20 }}
            >
              <div className="text-6xl mb-4">🚨</div>
              <h2 className="text-3xl font-bold text-red-400 mb-2">CRITICAL ALERT</h2>
              <p className="text-red-300 text-lg font-semibold mb-1">{emergencyData.zone}</p>
              <p className="text-slate-300 text-sm mb-6">
                Risk Score: <span className="text-red-400 font-bold text-lg">{emergencyData.risk_score?.toFixed(1)}/100</span>
              </p>
              <div className="grid grid-cols-2 gap-3 text-sm text-left mb-6">
                <div className="bg-red-950/40 border border-red-800/30 rounded-lg p-3">
                  <p className="text-slate-400 text-xs mb-1">Temperature</p>
                  <p className="text-white font-bold">{emergencyData.temperature?.toFixed(1)}°C</p>
                </div>
                <div className="bg-red-950/40 border border-red-800/30 rounded-lg p-3">
                  <p className="text-slate-400 text-xs mb-1">Gas Level</p>
                  <p className="text-white font-bold">{emergencyData.gas_level?.toFixed(1)}%</p>
                </div>
              </div>
              <p className="text-yellow-300 font-bold text-base mb-6">
                ⚠ IMMEDIATE EVACUATION REQUIRED
              </p>
              <div className="flex gap-3 justify-center">
                <button
                  onClick={dismissEmergency}
                  className="btn-ghost text-sm"
                >
                  <X size={14} /> Acknowledge
                </button>
                <button
                  onClick={dismissEmergency}
                  className="btn-danger text-sm font-bold"
                >
                  <AlertOctagon size={14} /> Initiate Emergency Protocol
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
