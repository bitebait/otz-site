export function securityExpires(from = new Date()): string {
  const day = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate()));
  day.setUTCDate(day.getUTCDate() + 350);
  return `${day.toISOString().slice(0, 10)}T00:00:00Z`;
}
