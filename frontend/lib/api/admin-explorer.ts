// Frontend client for the Data Explorer endpoints. Mirrors the shapes
// defined in AdminExplorerService.

import { apiRequest } from './client';

export type ExplorerTableMeta = {
  name: string;
  label: string;
  count: number;
};

export type ExplorerPageResult = {
  name: string;
  label: string;
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  // Column order as derived from the first row's keys. Empty array when
  // the collection has no documents yet.
  columns: string[];
  items: Record<string, unknown>[];
};

export function listExplorerTables(): Promise<ExplorerTableMeta[]> {
  return apiRequest<ExplorerTableMeta[]>('/admin/explorer/tables');
}

export function getExplorerTable(
  name: string,
  page: number,
  pageSize: number,
): Promise<ExplorerPageResult> {
  return apiRequest<ExplorerPageResult>(
    `/admin/explorer/tables/${encodeURIComponent(name)}`,
    { query: { page, pageSize } },
  );
}
