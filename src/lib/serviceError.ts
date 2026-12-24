/** The payments service reports errors as `detail`: a string, `{error}`, or FastAPI's list. */
export function serviceError(data: unknown, fallback: string): string {
  const detail = (data as { detail?: unknown } | null)?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) return (detail[0] as { msg?: string } | undefined)?.msg ?? fallback;
  return (detail as { error?: string } | undefined)?.error ?? fallback;
}
