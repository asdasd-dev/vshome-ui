const pad = (n: number) => String(n).padStart(2, "0");

export function fmtDate(ms: number | null | undefined): string {
  if (ms == null) return "";
  const d = new Date(ms);
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function fmtDay(ms: number | null | undefined): string {
  if (ms == null) return "";
  const d = new Date(ms);
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}`;
}

export function localToday(d: Date = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const BYTE_UNITS = ["Б", "КБ", "МБ", "ГБ", "ТБ"];

export function fmtBytes(bytes: number): string {
  let v = bytes, i = 0;
  while (v >= 1024 && i < BYTE_UNITS.length - 1) { v /= 1024; i++; }
  const n = i === 0 || v >= 10 ? String(Math.round(v)) : v.toFixed(1).replace(".", ",").replace(/,0$/, "");
  return `${n} ${BYTE_UNITS[i]}`;
}
