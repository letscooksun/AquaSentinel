const STATUS_STYLES = {
  NORMAL: {
    bg: 'bg-[#34D399]',
    text: 'text-[#1E293B]',
    dot: 'bg-white',
    label: 'NORMAL',
  },
  SUSPICIOUS: {
    bg: 'bg-[#F472B6]',
    text: 'text-white',
    dot: 'bg-[#FBBF24]',
    label: 'SUSPICIOUS',
  },
  UNCERTAIN: {
    bg: 'bg-[#F1F5F9]',
    text: 'text-[#1E293B]',
    dot: 'bg-[#64748B]',
    label: 'UNCERTAIN',
  },
  RESOLVED: {
    bg: 'bg-[#34D399]',
    text: 'text-[#1E293B]',
    dot: 'bg-white',
    label: 'Resolved after investigation',
  },
  ONLINE: {
    bg: 'bg-[#34D399]',
    text: 'text-[#1E293B]',
    dot: 'bg-white',
    label: 'ONLINE',
  },
  OFFLINE: {
    bg: 'bg-[#1E293B]',
    text: 'text-white',
    dot: 'bg-[#F472B6]',
    label: 'OFFLINE',
  },
  STALE: {
    bg: 'bg-[#FBBF24]',
    text: 'text-[#1E293B]',
    dot: 'bg-white',
    label: 'STALE',
  },
  DEMO: {
    bg: 'bg-[#FBBF24]',
    text: 'text-[#1E293B]',
    dot: 'bg-[#8B5CF6]',
    label: 'DEMO DATA',
  },
}

export function StatusBadge({ status, label, size = 'sm' }) {
  const key = resolveStatusKey(status)
  const style = STATUS_STYLES[key] || STATUS_STYLES.UNCERTAIN
  const textSize =
    size === 'lg' ? 'text-xs px-3.5 py-1' : 'text-[11px] px-2.5 py-0.5'

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border-2 border-[#1E293B] font-mono font-bold tracking-wide ${style.bg} ${style.text} ${textSize}`}
    >
      <span
        className={`h-2 w-2 rounded-full border border-[#1E293B] ${style.dot}`}
      />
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
