import type { Anomaly, AnomalyFilters, EmergingService, KPIs, WhitespaceZone } from './types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

async function fetchJSON<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    throw new Error(`API error ${res.status}: ${res.statusText}`);
  }
  return res.json() as Promise<T>;
}

export async function getKPIs(): Promise<KPIs> {
  return fetchJSON<KPIs>('/api/kpis');
}

export async function getAnomalies(filters?: AnomalyFilters): Promise<Anomaly[]> {
  const params = new URLSearchParams();
  if (filters?.niveau) params.set('niveau', filters.niveau);
  if (filters?.resolved !== undefined) params.set('resolved', String(filters.resolved));
  if (filters?.dateFrom) params.set('date_from', filters.dateFrom);
  if (filters?.dateTo) params.set('date_to', filters.dateTo);
  const query = params.toString() ? `?${params.toString()}` : '';
  return fetchJSON<Anomaly[]>(`/api/anomalies${query}`);
}

export async function getWhitespaceZones(): Promise<WhitespaceZone[]> {
  return fetchJSON<WhitespaceZone[]>('/api/whitespace');
}

export async function getEmergingServices(): Promise<EmergingService[]> {
  return fetchJSON<EmergingService[]>('/api/analytics/emerging-services');
}
