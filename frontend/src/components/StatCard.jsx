export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  badge,
  accent = 'default',
}) {
  const accentBorder =
    accent === 'warning'
      ? 'border-amber-500/35'
      : accent === 'good'
      ? 'border-emerald-500/30'
      : accent === 'cyan'
      ? 'border-cyan-500/30'
      : 'border-[#1e2d44]'

  return (
    <div
      className={`rounded-lg border ${accentBorder} bg-[#0f1724] p-4 flex flex-col justify-between gap-2`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
          {title}
        </span>
        {Icon && (
          <Icon className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
        )}
      </div>

      <div className="flex items-baseline justify-between gap-2">
        <span className="text-2xl font-semibold tracking-tight text-slate-100 font-mono tabular-nums">
          {value}
        </span>
        {badge}
      </div>

      {subtitle && (
        <p className="text-xs text-slate-400 leading-relaxed truncate" title={subtitle}>
          {subtitle}
        </p>
      )}
    </div>
  )
}
