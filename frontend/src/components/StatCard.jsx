export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  badge,
  accent = 'default',
}) {
  const iconCircleBg =
    accent === 'warning'
      ? 'bg-[#F472B6] text-white'
      : accent === 'good'
      ? 'bg-[#34D399] text-[#1E293B]'
      : accent === 'cyan'
      ? 'bg-[#8B5CF6] text-white'
      : 'bg-[#FBBF24] text-[#1E293B]'

  const cardClass =
    accent === 'warning' ? 'pg-sticker-featured' : 'pg-sticker-card'

  return (
    <div
      className={`group relative mt-4 ${cardClass} p-4 pt-7 flex flex-col justify-between gap-2.5`}
    >
      {Icon && (
        <div
          className={`pg-wiggle-target absolute -top-5 left-4 flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#1E293B] ${iconCircleBg} shadow-[2px_2px_0px_#1E293B]`}
        >
          <Icon className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" />
        </div>
      )}

      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
          {title}
        </span>
      </div>

      <div className="flex items-baseline justify-between gap-2 flex-wrap">
        <span className="font-display text-3xl font-extrabold tracking-tight text-[#1E293B] tabular-nums">
          {value}
        </span>
        {badge}
      </div>

      {subtitle && (
        <p
          className="text-xs font-medium text-[#64748B] leading-snug truncate"
          title={subtitle}
        >
          {subtitle}
        </p>
      )}
    </div>
  )
}
