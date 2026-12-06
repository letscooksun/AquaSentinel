import { Inbox } from 'lucide-react'

export function EmptyState({
  icon: Icon = Inbox,
  title = 'No telemetry available',
  description = 'No records match the current data source and filters.',
  action,
}) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-[#CBD5E1] bg-white p-8 text-center flex flex-col items-center justify-center gap-3">
      <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#1E293B] bg-[#FBBF24] text-[#1E293B] shadow-[3px_3px_0px_#1E293B]">
        <Icon className="h-5 w-5" strokeWidth={2.5} />
      </div>
      <h3 className="font-display text-lg font-bold text-[#1E293B]">
        {title}
      </h3>
      <p className="text-xs font-medium text-[#64748B] max-w-md">
        {description}
      </p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}
