import { useState } from 'react'
import { GitBranch, Plus, CheckCircle2 } from 'lucide-react'
import { useMonitoring } from '../context/MonitoringContext'
import { api } from '../services/api'
import { StatusBadge } from '../components/StatusBadge'
import { EmptyState } from '../components/EmptyState'
import { formatTimestamp } from '../utils/formatters'

export function PipelinesPage() {
  const { pipelines, sensors, refreshAll, isDemoMode } = useMonitoring()

  const [form, setForm] = useState({
    pipeline_id: '',
    name: '',
    material: 'Ductile Iron',
    diameter_mm: 150,
    installation_notes: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setFeedback(null)
    try {
      await api.createPipeline({
        ...form,
        diameter_mm: Number(form.diameter_mm) || null,
        data_source: isDemoMode ? 'demo' : 'hardware',
      })
      await refreshAll()
      setFeedback({
        type: 'success',
        message: `Pipeline ${form.pipeline_id} added.`,
      })
      setForm({
        pipeline_id: '',
        name: '',
        material: 'Ductile Iron',
        diameter_mm: 150,
        installation_notes: '',
      })
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Failed to create pipeline',
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-lg font-semibold text-slate-100">
            Pipeline Infrastructure Information
          </h1>
          {isDemoMode && <StatusBadge status="DEMO" />}
        </div>
        <p className="text-xs text-slate-400">
          Physical pipeline specifications, material metadata, and associated piezoelectric monitoring nodes.
        </p>
      </div>

      {/* Add Pipeline Form */}
      <section className="rounded-lg border border-[#1e2d44] bg-[#0f1724] p-4">
        <h2 className="text-sm font-semibold text-slate-100 mb-3 flex items-center gap-2">
          <Plus className="h-4 w-4 text-cyan-400" />
          Register Monitored Pipeline
        </h2>
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
        >
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">
              Pipeline ID *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. PIPE-001"
              value={form.pipeline_id}
              onChange={(e) =>
                setForm({ ...form, pipeline_id: e.target.value })
              }
              className="w-full rounded-md border border-[#243652] bg-[#0b111d] px-3 py-1.5 text-xs font-mono text-slate-100 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1">
              Pipeline Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. North Distribution Main"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-md border border-[#243652] bg-[#0b111d] px-3 py-1.5 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1">
              Material *
            </label>
            <select
              value={form.material}
              onChange={(e) => setForm({ ...form, material: e.target.value })}
              className="w-full rounded-md border border-[#243652] bg-[#0b111d] px-3 py-1.5 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
            >
              <option value="Ductile Iron">Ductile Iron</option>
              <option value="HDPE">HDPE</option>
              <option value="PVC">PVC</option>
              <option value="Carbon Steel">Carbon Steel</option>
              <option value="Copper">Copper</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1">
              Installation Info
            </label>
            <input
              type="text"
              placeholder="e.g. Buried 1.4m, installed 2021"
              value={form.installation_notes}
              onChange={(e) =>
                setForm({ ...form, installation_notes: e.target.value })
              }
              className="w-full rounded-md border border-[#243652] bg-[#0b111d] px-3 py-1.5 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-md border border-cyan-500/40 bg-cyan-500/15 px-4 py-1.5 text-xs font-medium text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Saving...' : 'Add Pipeline'}
            </button>
          </div>
        </form>

        {feedback && (
          <div
            className={`mt-3 rounded border px-3 py-2 text-xs flex items-center gap-2 ${
              feedback.type === 'success'
                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
                : 'border-rose-500/35 bg-rose-500/10 text-rose-200'
            }`}
          >
            {feedback.type === 'success' && (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}
      </section>

      {/* Pipeline Cards */}
      {pipelines.length === 0 ? (
        <EmptyState
          icon={GitBranch}
          title="No pipelines registered"
          description="Add a pipeline above or register a sensor with a pipeline ID to auto-associate it."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {pipelines.map((pipeline) => {
            const attachedSensors = sensors.filter(
              (s) => s.pipeline_id === pipeline.pipeline_id
            )
            return (
              <div
                key={pipeline.pipeline_id}
                className="rounded-lg border border-[#1e2d44] bg-[#0f1724] p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-cyan-300">
                        {pipeline.pipeline_id}
                      </span>
                      {pipeline.data_source === 'demo' && (
                        <StatusBadge status="DEMO" />
                      )}
                    </div>
                    <h3 className="text-sm font-semibold text-slate-100 mt-0.5">
                      {pipeline.name}
                    </h3>
                  </div>
                  <StatusBadge
                    status={pipeline.monitoring_status || 'UNCERTAIN'}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded border border-[#1e2d44] bg-[#0b111d] p-2.5">
                    <div className="text-[11px] text-slate-400">Material</div>
                    <div className="font-medium text-slate-200 mt-0.5">
                      {pipeline.material}
                    </div>
                  </div>
                  <div className="rounded border border-[#1e2d44] bg-[#0b111d] p-2.5">
                    <div className="text-[11px] text-slate-400">
                      Nominal Diameter
                    </div>
                    <div className="font-mono text-slate-200 mt-0.5">
                      {pipeline.diameter_mm
                        ? `${pipeline.diameter_mm} mm`
                        : 'Unspecified'}
                    </div>
                  </div>
                </div>

                <div className="rounded border border-[#1e2d44] bg-[#0b111d] p-2.5 text-xs">
                  <div className="text-[11px] text-slate-400">
                    Installation Information
                  </div>
                  <div className="text-slate-200 mt-0.5">
                    {pipeline.installation_notes ||
                      'No installation notes recorded.'}
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 mt-1">
                    Created: {formatTimestamp(pipeline.created_at)}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
                    Associated Sensors ({attachedSensors.length})
                  </div>
                  {attachedSensors.length === 0 ? (
                    <div className="text-xs text-slate-500">
                      No sensors attached.
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {attachedSensors.map((s) => (
                        <span
                          key={s.device_id}
                          className="inline-flex items-center gap-1.5 rounded border border-[#243652] bg-[#0b111d] px-2.5 py-1 text-xs font-mono text-slate-200"
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              s.is_online ? 'bg-emerald-400' : 'bg-rose-400'
                            }`}
                          />
                          {s.device_id}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
