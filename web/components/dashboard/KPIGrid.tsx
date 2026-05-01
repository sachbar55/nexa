import React from 'react';
import { KPICard } from './KPICard';
import type { KPIs } from '@/lib/types';

interface KPIGridProps {
  data?: KPIs;
  loading?: boolean;
}

export function KPIGrid({ data, loading = false }: KPIGridProps) {
  const totalAnomalies = data
    ? data.anomaliesCount.high + data.anomaliesCount.medium + data.anomaliesCount.low
    : 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
      <KPICard
        title="GMV — Volume transactions"
        value={data ? `${(data.gmv / 1_000_000).toFixed(1)}M MAD` : '—'}
        subtitle="Volume total des transactions"
        change={12}
        color="blue"
        loading={loading}
        icon={
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        }
      />

      <KPICard
        title="ARR — Revenu annuel récurrent"
        value={data ? `${(data.arr / 1_000_000).toFixed(2)}M MAD` : '—'}
        subtitle="Revenu annuel récurrent"
        change={8}
        color="green"
        loading={loading}
        icon={
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
          </svg>
        }
      />

      <KPICard
        title="Délai 1er devis < 24h"
        value={data ? `${data.avgFirstQuoteDelay}%` : '—'}
        subtitle="Demandes avec devis en moins de 24h"
        change={5}
        color="indigo"
        loading={loading}
        icon={
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        }
      />

      <KPICard
        title="Taux réponse artisan"
        value={data ? `${data.artisanResponseRate}%` : '—'}
        subtitle="Artisans actifs répondant < 4h"
        change={-2}
        color="yellow"
        loading={loading}
        icon={
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
        }
      />

      <KPICard
        title="Note moyenne"
        value={data ? `${data.avgRating.toFixed(1)} / 5` : '—'}
        subtitle="Note agrégée toutes missions"
        change={1}
        color="green"
        loading={loading}
        icon={
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
          </svg>
        }
      />

      <KPICard
        title="Rétention artisan"
        value={data ? `${data.artisanRetention}%` : '—'}
        subtitle="Artisans avec 2+ missions / 3 mois"
        change={3}
        color="purple"
        loading={loading}
        icon={
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        }
      />

      <KPICard
        title="NPS Score"
        value={data ? data.nps : '—'}
        subtitle="Net Promoter Score"
        change={4}
        color="blue"
        loading={loading}
        icon={
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        }
      />

      <KPICard
        title="Anomalies actives"
        value={data ? totalAnomalies : '—'}
        subtitle={
          data
            ? `🔴 ${data.anomaliesCount.high} critique · 🟠 ${data.anomaliesCount.medium} moyen · 🟡 ${data.anomaliesCount.low} faible`
            : 'Chargement…'
        }
        color="red"
        loading={loading}
        icon={
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.07 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
        }
      />
    </div>
  );
}
