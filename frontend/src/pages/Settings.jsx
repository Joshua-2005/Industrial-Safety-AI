import { useState } from 'react'
import { motion } from 'framer-motion'
import { Settings as SettingsIcon, Key, Bell, Shield, Database, Save, Eye, EyeOff } from 'lucide-react'
import toast from 'react-hot-toast'

export default function Settings() {
  const [apiKey, setApiKey] = useState('')
  const [showKey, setShowKey] = useState(false)
  const [pollInterval, setPollInterval] = useState(3)
  const [notifications, setNotifications] = useState({
    critical: true,
    high: true,
    medium: false,
    email: false,
  })

  const handleSave = () => {
    toast.success('Settings saved (demo mode — values not persisted)')
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-white">Settings</h1>
        <p className="text-sm text-slate-500 mt-0.5">Configure the Industrial Safety Intelligence Platform</p>
      </div>

      {/* API Configuration */}
      <div className="glass-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-yellow-600 to-yellow-400 flex items-center justify-center">
            <Key size={14} className="text-white" />
          </div>
          <h2 className="text-base font-bold text-white">AI Configuration</h2>
        </div>
        <div className="space-y-4">
          <div>
            <label className="text-xs text-slate-400 mb-1.5 block">Google Gemini API Key</label>
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                className="form-input pr-10"
                placeholder="AIza..."
                value={apiKey}
                onChange={e => setApiKey(e.target.value)}
              />
              <button
                onClick={() => setShowKey(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
            <p className="text-xs text-slate-600 mt-1">Required for AI-powered explanations and the RAG assistant</p>
          </div>
          <div>
            <label className="text-xs text-slate-400 mb-1.5 block">Sensor Poll Interval (seconds)</label>
            <input
              type="number"
              className="form-input"
              min={1} max={60}
              value={pollInterval}
              onChange={e => setPollInterval(Number(e.target.value))}
            />
          </div>
        </div>
      </div>

      {/* Notifications */}
      <div className="glass-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-600 to-blue-400 flex items-center justify-center">
            <Bell size={14} className="text-white" />
          </div>
          <h2 className="text-base font-bold text-white">Alert Notifications</h2>
        </div>
        <div className="space-y-3">
          {[
            { key: 'critical', label: 'Critical Risk Alerts', description: 'Emergency popup + alarm on CRITICAL risk' },
            { key: 'high', label: 'High Risk Warnings', description: 'Notify when any zone reaches HIGH risk' },
            { key: 'medium', label: 'Medium Risk Notifications', description: 'Alert for medium risk conditions' },
            { key: 'email', label: 'Email Notifications', description: 'Send alerts via email (configure SMTP)' },
          ].map(({ key, label, description }) => (
            <div key={key} className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
              <div>
                <p className="text-sm text-white font-medium">{label}</p>
                <p className="text-xs text-slate-500">{description}</p>
              </div>
              <button
                onClick={() => setNotifications(p => ({ ...p, [key]: !p[key] }))}
                className={`w-11 h-6 rounded-full transition-colors relative ${
                  notifications[key] ? 'bg-blue-600' : 'bg-slate-700'
                }`}
              >
                <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${
                  notifications[key] ? 'left-6' : 'left-1'
                }`} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* System Info */}
      <div className="glass-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-slate-600 to-slate-500 flex items-center justify-center">
            <Database size={14} className="text-white" />
          </div>
          <h2 className="text-base font-bold text-white">System Information</h2>
        </div>
        <div className="space-y-2 text-sm">
          {[
            { label: 'Platform Version', value: '1.0.0' },
            { label: 'Database', value: 'SQLite (industrial_safety.db)' },
            { label: 'AI Engine', value: 'Rule-based + Gemini 1.5 Flash' },
            { label: 'Vector Store', value: 'FAISS (in-memory)' },
            { label: 'Backend', value: 'FastAPI + Python 3.11' },
            { label: 'Frontend', value: 'React 19 + Vite + Tailwind CSS' },
          ].map(({ label, value }) => (
            <div key={label} className="flex justify-between py-1.5 border-b border-white/5 last:border-0">
              <span className="text-slate-500">{label}</span>
              <span className="text-slate-300 font-mono text-xs">{value}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-end">
        <button onClick={handleSave} className="btn-primary">
          <Save size={14} /> Save Settings
        </button>
      </div>
    </div>
  )
}
