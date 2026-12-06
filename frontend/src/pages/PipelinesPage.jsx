import { useState } from 'react'
import { CheckCircle2, GitBranch, Plus } from 'lucide-react'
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

  const headerColors = ['bg-[#8B5CF6] text-white', 'bg-[#F472B6] text-white', 'bg-[#FBBF24] text-[#1E293B]']

  return (
    <div className="space-y-8">
      <div className="pg-sticker-card p-5">
        <div className="flex items-center gap-2.5">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1E293B]">
            Pipeline Infrastructure Information
          </h1>
          {isDemoMode && <StatusBadge status="DEMO" />}
        </div>
        <p className="text-xs font-medium text-[#64748B] mt-0.5">
          Physical pipeline specifications, material metadata, and associated piezoelectric monitoring nodes.
        </p>
      </div>

      {/* Add Pipeline Form */}
      <section className="pg-sticker-card overflow-hidden">
        <div className="bg-[#34D399] border-b-2 border-[#1E293B] px-5 py-3 text-[#1E293B] flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#1E293B] bg-white text-[#1E293B]">
            <Plus className="h-4 w-4" strokeWidth={2.5} />
          </span>
          <h2 className="font-display text-lg font-extrabold">
            Register Monitored Pipeline
          </h2>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4"
        >
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wide text-[#64748B] mb-1">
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
              className="pg-input w-full px-3 py-2 text-xs font-mono font-bold"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wide text-[#64748B] mb-1">
              Pipeline Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. North Distribution Main"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="pg-input w-full px-3 py-2 text-xs font-medium"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wide text-[#64748B] mb-1">
              Material *
            </label>
            <select
              value={form.material}
              onChange={(e) => setForm({ ...form, material: e.target.value })}
              className="pg-input w-full px-3 py-2 text-xs font-bold"
            >
              <option value="Ductile Iron">Ductile Iron</option>
              <option value="HDPE">HDPE</option>
              <option value="PVC">PVC</option>
              <option value="Carbon Steel">Carbon Steel</option>
              <option value="Copper">Copper</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wide text-[#64748B] mb-1">
              Installation Info
            </label>
            <input
              type="text"
              placeholder="e.g. Buried 1.4m, installed 2021"
              value={form.installation_notes}
              onChange={(e) =>
                setForm({ ...form, installation_notes: e.target.value })
              }
              className="pg-input w-full px-3 py-2 text-xs font-medium"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={submitting}
              className="pg-btn-candy w-full px-4 py-2 text-xs min-h-[44px] disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Saving...' : 'Add Pipeline'}
            </button>
          </div>
        </form>

        {feedback && (
          <div
            className={`mx-5 mb-5 rounded-xl border-2 border-[#1E293B] px-3.5 py-2.5 text-xs font-bold flex items-center gap-2 ${
              feedback.type === 'success'
                ? 'bg-[#34D399]/30 text-[#1E293B]'
                : 'bg-[#F472B6]/25 text-[#1E293B]'
            }`}
          >
            {feedback.type === 'success' && (
              <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={2.5} />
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
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {pipelines.map((pipeline, index) => {
            const attachedSensors = sensors.filter(
              (s) => s.pipeline_id === pipeline.pipeline_id
            )
            const headerClass = headerColors[index % headerColors.length]
            return (
              <div
                key={pipeline.pipeline_id}
                className="pg-sticker-card overflow-hidden"
              >
                <div
                  className={`${headerClass} border-b-2 border-[#1E293B] px-5 py-3.5 flex items-start justify-between gap-2`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full border-2 border-[#1E293B] bg-white px-2.5 py-0.5 font-mono text-xs font-bold text-[#1E293B]">
                        {pipeline.pipeline_id}
                      </span>
                      {pipeline.data_source === 'demo' && (
                        <StatusBadge status="DEMO" />
                      )}
                    </div>
                    <h3 className="font-display text-xl font-extrabold mt-2">
                      {pipeline.name}
                    </h3>
                  </div>
                  <StatusBadge
                    status={pipeline.monitoring_status || 'UNCERTAIN'}
                  />
                </div>

                <div className="p-5 space-y-4">
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="rounded-xl border-2 border-[#E2E8F0] bg-[#FFFDF5] p-3">
                      <div className="text-[11px] font-bold uppercase tracking-wide text-[#64748B]">
                        Material
                      </div>
                      <div className="font-bold text-[#1E293B] mt-0.5">
                        {pipeline.material}
                      </div>
                    </div>
                    <div className="rounded-xl border-2 border-[#E2E8F0] bg-[#FFFDF5] p-3">
                      <div className="text-[11px] font-bold uppercase tracking-wide text-[#64748B]">
                        Nominal Diameter
                      </div>
                      <div className="font-mono font-bold text-[#1E293B] mt-0.5">
                        {pipeline.diameter_mm
                          ? `${pipeline.diameter_mm} mm`
                          : 'Unspecified'}
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border-2 border-[#E2E8F0] bg-[#F1F5F9] p-3 text-xs">
                    <div className="text-[11px] font-bold uppercase tracking-wide text-[#64748B]">
                      Installation Information
                    </div>
                    <div className="font-medium text-[#1E293B] mt-0.5">
                      {pipeline.installation_notes ||
                        'No installation notes recorded.'}
                    </div>
                    <div className="text-[11px] font-mono text-[#64748B] mt-1">
                      Created: {formatTimestamp(pipeline.created_at)}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] mb-2">
                      Associated Sensors ({attachedSensors.length})
                    </div>
                    {attachedSensors.length === 0 ? (
                      <div className="text-xs text-[#64748B]">
                        No sensors attached.
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {attachedSensors.map((s) => (
                          <span
                            key={s.device_id}
                            className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#1E293B] bg-white px-3 py-1 text-xs font-mono font-bold text-[#1E293B] shadow-[2px_2px_0px_#1E293B]"
                          >
                            <span
                              className={`h-2.5 w-2.5 rounded-full border border-[#1E293B] ${
                                s.is_online ? 'bg-[#34D399]' : 'bg-[#F472B6]'
                              }`}
                            />
                            {s.device_id}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
