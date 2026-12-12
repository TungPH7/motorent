import type { QueryClient, QueryKey } from '@tanstack/react-query';

interface ListResponse<T> {
  data: T[];
}

/** Puts a saved item in place of its old copy in a cached `{ data: [...] }` list. */
export function replaceInList<T extends { id: string }>(
  client: QueryClient,
  key: QueryKey,
  saved: T,
): void {
  client.setQueryData<ListResponse<T>>(key, (old) =>
    old ? { data: old.data.map((item) => (item.id === saved.id ? saved : item)) } : old,
  );
}

/** Adds a created item at the end of a cached `{ data: [...] }` list (lists are oldest first). */
export function appendToList<T>(client: QueryClient, key: QueryKey, created: T): void {
  client.setQueryData<ListResponse<T>>(key, (old) =>
    old ? { data: [...old.data, created] } : old,
  );
}
