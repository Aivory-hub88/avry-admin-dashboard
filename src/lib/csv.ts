/**
 * Escapes one CSV field. Spreadsheets treat a leading =, +, - or @ as a
 * formula, and these values are typed in by outsiders, so quoting alone would
 * not stop it. They also drop the 0 from a phone number like 0812…; the
 * apostrophe keeps both as text.
 */
export function csvCell(value: unknown): string {
  const raw = value === null || value === undefined ? "" : String(value);
  const safe = typeof value === "string" && /^(\s*[=+\-@]|0\d)/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function toCsv(headers: string[], rows: unknown[][]): string {
  return [headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
}

/** Saves rows already in the browser as `<name>-<Jakarta date>.csv`. */
export function downloadCsv(name: string, headers: string[], rows: unknown[][]) {
  // The byte-order mark makes Excel read it as UTF-8 rather than mangle accents.
  const blob = new Blob(["\uFEFF" + toCsv(headers, rows)], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${name}-${new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" })}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
