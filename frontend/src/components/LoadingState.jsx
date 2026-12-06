export function LoadingState({ label = 'Loading telemetry data...' }) {
  return (
    <div className="rounded-2xl border-2 border-[#1E293B] bg-white p-8 pg-pop-shadow flex items-center justify-center gap-3 text-xs font-mono font-bold text-[#1E293B]">
      <span className="h-5 w-5 rounded-full border-2 border-[#1E293B] border-t-[#8B5CF6] animate-spin" />
      <span>{label}</span>
    </div>
  )
}
