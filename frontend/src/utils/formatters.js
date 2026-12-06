export function formatTimestamp(isoString) {
  if (!isoString) return '—'
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return 'Invalid timestamp'
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
}

export function formatShortTime(isoString) {
  if (!isoString) return '—'
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
}

export function formatRelativeAge(isoString) {
  if (!isoString) return 'No data received'
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return 'Unknown'
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000))
  if (diffSec < 5) return 'Just now'
  if (diffSec < 60) return `${diffSec}s ago`
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin}m ${diffSec % 60}s ago`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${diffHr}h ${diffMin % 60}m ago`
  const diffDay = Math.floor(diffHr / 24)
  return `${diffDay}d ago`
}

export function formatMetric(value, decimals = 4) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '—'
  }
  return Number(value).toFixed(decimals)
}

export function formatUnitLabel(unit) {
  switch (unit) {
    case 'raw_adc':
    case 'raw_adc_counts':
      return 'Raw ADC (uncalibrated)'
    case 'volts':
    case 'normalized_voltage':
      return 'V (uncalibrated piezoelectric)'
    case 'mm/s':
      return 'mm/s (calibrated)'
    default:
      return unit ? `${unit} (uncalibrated)` : 'Uncalibrated units'
  }
}

export function normalizeClassification(status) {
  if (!status) return 'UNCERTAIN'
  const upper = String(status).toUpperCase()
  if (upper === 'NORMAL') return 'NORMAL'
  if (upper === 'SUSPICIOUS') return 'SUSPICIOUS'
  return 'UNCERTAIN'
}
