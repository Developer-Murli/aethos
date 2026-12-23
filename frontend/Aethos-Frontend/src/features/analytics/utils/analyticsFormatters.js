export function formatCount(value) {
  return new Intl.NumberFormat().format(Number(value || 0));
}

export function formatDuration(value) {
  const duration = Number(value || 0);
  if (!Number.isFinite(duration)) return '—';
  return `${duration.toLocaleString(undefined, { maximumFractionDigits: 1 })} ms`;
}

export function outcomeColor(outcome = '') {
  const key = String(outcome).toUpperCase();
  if (key.includes('FORWARDED') || key.includes('SUCCESS')) return '#72A989';
  if (key.includes('RATE_LIMIT') || key.includes('REPLAY')) return '#E8A85E';
  if (key.includes('TARGET') || key.includes('GATEWAY_ERROR') || key.includes('ERROR')) return '#D97868';
  if (key.includes('NOT_FOUND') || key.includes('METHOD')) return '#8299B8';
  return '#9A9A91';
}

export function buildDateWindow(preset, customFrom, customTo) {
  const to = new Date();
  let from = new Date(to);
  if (preset === '7d') from.setDate(from.getDate() - 7);
  else if (preset === '30d') from.setDate(from.getDate() - 30);
  else if (preset === 'custom') {
    if (!customFrom || !customTo) throw new Error('Choose both a start date and an end date.');
    from = new Date(`${customFrom}T00:00:00`);
    const customEnd = new Date(`${customTo}T23:59:59.999`);
    if (!Number.isFinite(from.getTime()) || !Number.isFinite(customEnd.getTime())) {
      throw new Error('Choose valid start and end dates.');
    }
    if (from >= customEnd) throw new Error('The start date must be before the end date.');
    if (Math.floor((customEnd - from) / 86400000) > 31) throw new Error('Analytics date range cannot exceed 31 days.');
    return { from: from.toISOString(), to: customEnd.toISOString() };
  } else from.setHours(from.getHours() - 24);
  return { from: from.toISOString(), to: to.toISOString() };
}

export function toLocalDateInput(date) {
  const value = new Date(date);
  const offset = value.getTimezoneOffset() * 60000;
  return new Date(value.getTime() - offset).toISOString().slice(0, 10);
}
