export function validClientId(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= 191
    && value === value.trim() && !/[\u0000-\u001f\u007f]/.test(value);
}
export function clientIdentity(row: { id: string; clientId: string | null }): string {
  return row.clientId ?? row.id;
}
export function indexClientIds<T extends { id: string; clientId: string | null }>(rows: readonly T[]): Map<string, T> {
  return new Map(rows.map(row => [clientIdentity(row), row]));
}
