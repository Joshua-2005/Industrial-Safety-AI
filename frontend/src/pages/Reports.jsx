import { useState } from 'react'
import { motion } from 'framer-motion'
import { FileText, Download, Calendar, BarChart2, AlertTriangle, TrendingUp, Loader, RefreshCw } from 'lucide-react'
import api from '../lib/api'
import { useFetch } from '../hooks/usePolling'
import { LoadingSpinner } from '../components/ui/Cards'
import { formatDateShort } from '../lib/utils'
import toast from 'react-hot-toast'

const REPORT_TYPES = [
  {
    type: 'DAILY',
    label: 'Daily Safety Report',
    description: 'Comprehensive daily summary of all safety metrics, incidents, and sensor readings',
    icon: Calendar,
    color: 'from-blue-600 to-blue-500',
  },
  {
    type: 'WEEKLY',
    label: 'Weekly Safety Report',
    description: 'Weekly trend analysis, KPI performance, and incident summary',
    icon: TrendingUp,
    color: 'from-cyan-600 to-cyan-500',
  },
  {
    type: 'INCIDENT',
    label: 'Incident Analysis Report',
    description: 'Detailed analysis of all recorded incidents with root cause and recommendations',
    icon: AlertTriangle,
    color: 'from-orange-600 to-orange-500',
  },
  {
    type: 'RISK',
    label: 'Risk Assessment Report',
    description: 'AI-powered risk analysis across all zones with predictive insights',
    icon: BarChart2,
    color: 'from-purple-600 to-purple-500',
  },
]

export default function Reports() {
  const [generating, setGenerating] = useState({})
  const { data: reports, loading, refetch } = useFetch('/reports')

  const generateReport = async (type) => {
    setGenerating(prev => ({ ...prev, [type]: true }))
    try {
      await api.post(`/reports/generate/${type}`)
      toast.success(`${type} report generated successfully`)
      refetch()
    } catch {
      toast.error('Failed to generate report')
    } finally {
      setGenerating(prev => ({ ...prev, [type]: false }))
    }
  }

  const downloadReport = async (id, title) => {
    try {
      const res = await api.get(`/reports/download/${id}`, { responseType: 'blob' })
      const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }))
      const a = document.createElement('a')
      a.href = url
      a.download = `${title.replace(/\s+/g, '_')}.pdf`
      a.click()
      URL.revokeObjectURL(url)
      toast.success('Report downloaded')
    } catch {
      toast.error('Failed to download report')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Reports</h1>
          <p className="text-sm text-slate-500 mt-0.5">Generate and download professional safety reports</p>
        </div>
        <button onClick={refetch} className="btn-ghost text-xs">
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      {/* Report Generator Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {REPORT_TYPES.map(({ type, label, description, icon: Icon, color }) => (
          <motion.div
            key={type}
            className="glass-card p-5 glass-card-hover"
            whileHover={{ y: -2 }}
          >
            <div className="flex items-start gap-4">
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center shrink-0`}>
                <Icon size={22} className="text-white" />
              </div>
              <div className="flex-1">
                <h3 className="text-base font-bold text-white">{label}</h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">{description}</p>
              </div>
            </div>
            <button
              onClick={() => generateReport(type)}
              disabled={generating[type]}
              className="btn-primary w-full mt-4 text-sm justify-center"
            >
              {generating[type] ? (
                <><Loader size={14} className="animate-spin" /> Generating...</>
              ) : (
                <><FileText size={14} /> Generate PDF</>
              )}
            </button>
          </motion.div>
        ))}
      </div>

      {/* Report History */}
      <div>
        <h2 className="text-lg font-bold text-white mb-4">Generated Reports</h2>
        <div className="glass-card overflow-hidden">
          {loading ? (
            <LoadingSpinner text="Loading reports..." />
          ) : !reports?.length ? (
            <div className="py-12 text-center">
              <FileText size={32} className="text-slate-600 mx-auto mb-3" />
              <p className="text-slate-500 text-sm">No reports generated yet</p>
              <p className="text-slate-600 text-xs mt-1">Click a report type above to generate your first report</p>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Report</th>
                  <th>Type</th>
                  <th>Generated</th>
                  <th>Summary</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {reports.map(r => (
                  <tr key={r.id}>
                    <td>
                      <div className="flex items-center gap-2">
                        <FileText size={14} className="text-blue-400" />
                        <span className="text-sm text-white">{r.title}</span>
                      </div>
                    </td>
                    <td>
                      <span className="badge text-xs risk-low border-blue-500/30 text-blue-400 bg-blue-900/20">
                        {r.report_type}
                      </span>
                    </td>
                    <td className="text-xs text-slate-400">{formatDateShort(r.created_at)}</td>
                    <td className="text-xs text-slate-400 max-w-[200px] truncate">{r.summary}</td>
                    <td>
                      <button
                        onClick={() => downloadReport(r.id, r.title)}
                        className="btn-ghost text-xs py-1 px-2"
                      >
                        <Download size={12} /> PDF
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}
