import { NavLink } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  LayoutDashboard, Activity, Map, AlertTriangle, 
  MessageSquare, FileText, Settings, Shield, Zap,
  Radio
} from 'lucide-react'

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard', exact: true },
  { to: '/sensors', icon: Activity, label: 'Live Sensors' },
  { to: '/heatmap', icon: Map, label: 'Plant Heatmap' },
  { to: '/incidents', icon: AlertTriangle, label: 'Incidents' },
  { to: '/assistant', icon: MessageSquare, label: 'AI Assistant' },
  { to: '/reports', icon: FileText, label: 'Reports' },
  { to: '/settings', icon: Settings, label: 'Settings' },
]

export default function Sidebar({ collapsed }) {
  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 72 : 240 }}
      transition={{ duration: 0.2, ease: 'easeInOut' }}
      className="flex flex-col h-screen bg-navy-900 border-r border-white/5 overflow-hidden shrink-0"
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-white/5">
        <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center shrink-0 shadow-lg">
          <Shield size={18} className="text-white" />
        </div>
        {!collapsed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="overflow-hidden"
          >
            <p className="text-sm font-bold text-white leading-tight">SafetyAI</p>
            <p className="text-xs text-slate-500 leading-tight">Industrial Platform</p>
          </motion.div>
        )}
      </div>

      {/* Live Status */}
      {!collapsed && (
        <div className="mx-3 my-3 flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
          <div className="pulse-dot green" />
          <span className="text-xs text-emerald-400 font-medium">System Online</span>
          <Radio size={11} className="text-emerald-400 ml-auto" />
        </div>
      )}

      {/* Nav Items */}
      <nav className="flex-1 px-2 py-2 space-y-1 overflow-y-auto">
        {navItems.map(({ to, icon: Icon, label, exact }) => (
          <NavLink
            key={to}
            to={to}
            end={exact}
            className={({ isActive }) =>
              `sidebar-item ${isActive ? 'active' : ''} ${collapsed ? 'justify-center' : ''}`
            }
            data-tooltip={collapsed ? label : undefined}
          >
            <Icon size={18} className="shrink-0" />
            {!collapsed && <span className="truncate">{label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Bottom */}
      <div className="p-3 border-t border-white/5">
        {!collapsed ? (
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-600/10">
            <Zap size={14} className="text-blue-400" />
            <div>
              <p className="text-xs font-semibold text-blue-300">AI Engine</p>
              <p className="text-xs text-slate-500">Risk analysis active</p>
            </div>
          </div>
        ) : (
          <div className="flex justify-center">
            <Zap size={16} className="text-blue-400" />
          </div>
        )}
      </div>
    </motion.aside>
  )
}
