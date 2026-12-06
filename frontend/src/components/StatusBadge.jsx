const STATUS_STYLES = {
  NORMAL: {
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-500/30',
    text: 'text-emerald-300',
    dot: 'bg-emerald-400',
    label: 'NORMAL',
  },
  SUSPICIOUS: {
    bg: 'bg-amber-500/15',
    border: 'border-amber-500/40',
    text: 'text-amber-300',
    dot: 'bg-amber-400',
    label: 'SUSPICIOUS',
  },
  UNCERTAIN: {
    bg: 'bg-slate-500/15',
    border: 'border-slate-500/35',
    text: 'text-slate-300',
    dot: 'bg-slate-400',
    label: 'UNCERTAIN',
  },
  RESOLVED: {
    bg: 'bg-teal-500/10',
    border: 'border-teal-500/30',
    text: 'text-teal-300',
    dot: 'bg-teal-400',
    label: 'Resolved after investigation',
  },
  ONLINE: {
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-500/30',
    text: 'text-emerald-300',
    dot: 'bg-emerald-400',
    label: 'ONLINE',
  },
  OFFLINE: {
    bg: 'bg-rose-500/10',
    border: 'border-rose-500/30',
    text: 'text-rose-300',
    dot: 'bg-rose-400',
    label: 'OFFLINE',
  },
  STALE: {
    bg: 'bg-amber-500/10',
    border: 'border-amber-500/30',
    text: 'text-amber-300',
    dot: 'bg-amber-400',
    label: 'STALE',
  },
  DEMO: {
    bg: 'bg-sky-500/15',
    border: 'border-sky-400/40',
    text: 'text-sky-300',
    dot: 'bg-sky-400',
    label: 'DEMO DATA',
  },
}

export function StatusBadge({ status, label, size = 'sm' }) {
  const key = resolveStatusKey(status)
  const style = STATUS_STYLES[key] || STATUS_STYLES.UNCERTAIN
  const textSize = size === 'lg' ? 'text-xs px-2.5 py-1' : 'text-[11px] px-2 py-0.5'

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border font-mono font-medium tracking-wide ${style.bg} ${style.border} ${style.text} ${textSize}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      <span>{label || style.label}</span>
    </span>
  )
}

function resolveStatusKey(status) {
  if (!status) return 'UNCERTAIN'
  const val = String(status).toUpperCase()
  if (val.includes('RESOLVED')) return 'RESOLVED'
  if (val === 'SUSPICIOUS') return 'SUSPICIOUS'
  if (val === 'NORMAL') return 'NORMAL'
  if (val === 'ONLINE' || val === 'CONNECTED') return 'ONLINE'
  if (val === 'OFFLINE' || val === 'DISCONNECTED') return 'OFFLINE'
  if (val === 'STALE') return 'STALE'
  if (val === 'DEMO' || val === 'DEMO DATA') return 'DEMO'
  return 'UNCERTAIN'
}
