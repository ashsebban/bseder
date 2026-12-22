import { buildScopedStorageKey } from "./user-scoped-browser-storage";

type Resource = "goals" | "assignments";
const STORAGE_KEY = "beseder.server-synced-records.v1";

export function loadServerSyncedRecordIds(storageScope: string, resource: Resource): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(buildScopedStorageKey(STORAGE_KEY, storageScope));
    const records = raw ? JSON.parse(raw) : {};
    const ids: unknown = records[resource];
    return new Set(Array.isArray(ids) ? ids.filter((id): id is string => typeof id === "string") : []);
  } catch { return new Set(); }
}

// Keep historical IDs so a remote deletion remains distinguishable from an
// unsaved browser-only record, even after the server returns an empty snapshot.
export function rememberServerSyncedRecords(storageScope: string, resource: Resource, records: ReadonlyArray<{ id: string }>): void {
  if (typeof window === "undefined") return;
  try {
    const ids = loadServerSyncedRecordIds(storageScope, resource);
    for (const record of records) ids.add(record.id);
    const other = resource === "goals" ? "assignments" : "goals";
    window.localStorage.setItem(buildScopedStorageKey(STORAGE_KEY, storageScope), JSON.stringify({
      [resource]: [...ids], [other]: [...loadServerSyncedRecordIds(storageScope, other)],
    }));
  } catch { /* Browser storage may be unavailable. */ }
}
