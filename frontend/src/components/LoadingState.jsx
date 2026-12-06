export function LoadingState({ label = 'Loading telemetry data...' }) {
  return (
    <div className="rounded-lg border border-[#1e2d44] bg-[#0f1724] p-8 flex items-center justify-center gap-3 text-xs font-mono text-slate-400">
      <span className="h-3.5 w-3.5 rounded-full border-2 border-cyan-400 border-t-transparent animate-spin" />
      <span>{label}</span>
    </div>
  )
}
