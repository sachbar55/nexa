export interface KPIs {
  gmv: number;
  arr: number;
  avgFirstQuoteDelay: number;
  artisanResponseRate: number;
  avgRating: number;
  artisanRetention: number;
  nps: number;
  anomaliesCount: {
    high: number;
    medium: number;
    low: number;
  };
}

export interface Anomaly {
  id: string;
  type: string;
  niveau: 'high' | 'medium' | 'low';
  mission_id?: string;
  detail: string;
  action: string;
  date_detection: string;
  resolved: boolean;
}

export interface AnomalyFilters {
  niveau?: 'high' | 'medium' | 'low';
  resolved?: boolean;
  dateFrom?: string;
  dateTo?: string;
}

export interface WhitespaceZone {
  city: string;
  quartier?: string;
  metier: string;
  demand_count: number;
  response_rate: number;
}

export interface EmergingService {
  service: string;
  mention_count: number;
  action: string;
}

export interface NavItem {
  label: string;
  labelAr: string;
  href: string;
  icon: string;
}
