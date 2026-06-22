import { useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import { Search, Filter, Download, Plus, AlertTriangle, X } from 'lucide-react'
import api from '../lib/api'
import { useFetch } from '../hooks/usePolling'
import { RiskBadge, LoadingSpinner, EmptyState, SectionHeader } from '../components/ui/Cards'
import { formatDate, INCIDENT_STATUS_COLORS } from '../lib/utils'
import toast from 'react-hot-toast'

const SEVERITY_OPTIONS = ['', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL']
const STATUS_OPTIONS = ['', 'OPEN', 'INVESTIGATING', 'RESOLVED']

function StatusBadge({ status }) {
  const colors = INCIDENT_STATUS_COLORS[status] || INCIDENT_STATUS_COLORS.OPEN
  return (
    <span className="badge text-xs" style={{ color: colors.text, background: colors.bg, borderColor: colors.border }}>
      {status}
    </span>
  )
}

export default function Incidents() {
  const [search, setSearch] = useState('')
  const [severity, setSeverity] = useState('')
  const [status, setStatus] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [newInc, setNewInc] = useState({ title: '', description: '', severity: 'LOW', zone: '', status: 'OPEN' })
  const [creating, setCreating] = useState(false)

  const url = useMemo(() => {
    const params = new URLSearchParams()
    if (severity) params.set('severity', severity)
    if (status) params.set('status', status)
    return `/incidents?${params}&limit=100`
  }, [severity, status])

  const { data, loading, refetch } = useFetch(url)

  const filtered = useMemo(() => {
    if (!data?.data) return []
    if (!search) return data.data
    const q = search.toLowerCase()
    return data.data.filter(i =>
      i.title.toLowerCase().includes(q) ||
      (i.zone || '').toLowerCase().includes(q) ||
      (i.description || '').toLowerCase().includes(q)
    )
  }, [data, search])

  const handleCreate = async () => {
    if (!newInc.title.trim()) { toast.error('Title is required'); return }
    setCreating(true)
    try {
      await api.post('/incidents', newInc)
      toast.success('Incident created successfully')
      setShowCreate(false)
      setNewInc({ title: '', description: '', severity: 'LOW', zone: '', status: 'OPEN' })
      refetch()
    } catch (err) {
      toast.error('Failed to create incident')
    } finally {
      setCreating(false)
    }
  }

  const handleUpdateStatus = async (id, newStatus) => {
    try {
      await api.patch(`/incidents/${id}`, { status: newStatus })
      toast.success(`Status updated to ${newStatus}`)
      refetch()
    } catch {
      toast.error('Failed to update incident')
    }
  }

  const exportCSV = () => {
    if (!filtered.length) return
    const headers = ['ID', 'Title', 'Severity', 'Status', 'Zone', 'Date']
    const rows = filtered.map(i => [
      i.id, `"${i.title}"`, i.severity, i.status, i.zone || 'N/A', i.timestamp?.slice(0, 10)
    ])
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `incidents_${Date.now()}.csv`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('CSV exported')
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Incident Management</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {data?.total || 0} total incidents recorded
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={exportCSV} className="btn-ghost text-xs">
            <Download size={13} /> Export CSV
          </button>
          <button onClick={() => setShowCreate(true)} className="btn-primary text-xs">
            <Plus size={13} /> New Incident
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            placeholder="Search incidents..."
            className="form-input pl-8"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <select value={severity} onChange={e => setSeverity(e.target.value)} className="form-input w-auto">
          <option value="">All Severities</option>
          {SEVERITY_OPTIONS.slice(1).map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={status} onChange={e => setStatus(e.target.value)} className="form-input w-auto">
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.slice(1).map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="glass-card overflow-hidden">
        {loading ? (
          <LoadingSpinner text="Loading incidents..." />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={AlertTriangle}
            title="No incidents found"
            description={search ? 'Try adjusting your search filters.' : 'No incidents have been recorded yet.'}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Title</th>
                  <th>Severity</th>
                  <th>Status</th>
                  <th>Zone</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(inc => (
                  <motion.tr
                    key={inc.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                  >
                    <td className="font-mono text-slate-500 text-xs">#{inc.id}</td>
                    <td>
                      <div>
                        <p className="text-sm text-white font-medium">{inc.title}</p>
                        {inc.zone && <p className="text-xs text-slate-500">{inc.zone}</p>}
                      </div>
                    </td>
                    <td><RiskBadge level={inc.severity} /></td>
                    <td><StatusBadge status={inc.status} /></td>
                    <td className="text-xs text-slate-400">{inc.zone || '—'}</td>
                    <td className="text-xs text-slate-400">{formatDate(inc.timestamp)}</td>
                    <td>
                      {inc.status !== 'RESOLVED' && (
                        <select
                          className="text-xs bg-slate-800 border border-white/10 rounded px-2 py-1 text-slate-300"
                          value={inc.status}
                          onChange={e => handleUpdateStatus(inc.id, e.target.value)}
                        >
                          <option value="OPEN">Open</option>
                          <option value="INVESTIGATING">Investigating</option>
                          <option value="RESOLVED">Resolved</option>
                        </select>
                      )}
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Incident Modal */}
      {showCreate && (
        <motion.div
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <motion.div
            className="glass-card p-6 w-full max-w-md"
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white">New Incident</h3>
              <button onClick={() => setShowCreate(false)} className="text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-slate-400 mb-1 block">Title *</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Incident title..."
                  value={newInc.title}
                  onChange={e => setNewInc(p => ({ ...p, title: e.target.value }))}
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 mb-1 block">Description</label>
                <textarea
                  className="form-input resize-none"
                  rows={3}
                  placeholder="Describe the incident..."
                  value={newInc.description}
                  onChange={e => setNewInc(p => ({ ...p, description: e.target.value }))}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-400 mb-1 block">Severity</label>
                  <select
                    className="form-input"
                    value={newInc.severity}
                    onChange={e => setNewInc(p => ({ ...p, severity: e.target.value }))}
                  >
                    {SEVERITY_OPTIONS.slice(1).map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-slate-400 mb-1 block">Zone</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. Zone A"
                    value={newInc.zone}
                    onChange={e => setNewInc(p => ({ ...p, zone: e.target.value }))}
                  />
                </div>
              </div>
            </div>
            <div className="flex gap-3 mt-5">
              <button onClick={() => setShowCreate(false)} className="btn-ghost flex-1">Cancel</button>
              <button onClick={handleCreate} disabled={creating} className="btn-primary flex-1">
                {creating ? 'Creating...' : 'Create Incident'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </div>
  )
}
