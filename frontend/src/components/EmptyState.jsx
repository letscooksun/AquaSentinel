import { Inbox } from 'lucide-react'

export function EmptyState({
  icon: Icon = Inbox,
  title = 'No telemetry available',
  description = 'No records match the current data source and filters.',
  action,
}) {
  return (
    <div className="rounded-lg border border-dashed border-[#263854] bg-[#0f1724]/60 p-8 text-center flex flex-col items-center justify-center gap-2">
      <div className="rounded-full bg-[#152033] p-2.5 text-slate-400">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="text-sm font-semibold text-slate-200">{title}</h3>
      <p className="text-xs text-slate-400 max-w-md">{description}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}
