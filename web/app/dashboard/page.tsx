'use client';

import { useEffect, useState } from 'react';
import { Header } from '@/components/layout/Header';
import { KPIGrid } from '@/components/dashboard/KPIGrid';
import { getKPIs } from '@/lib/api';
import type { KPIs } from '@/lib/types';

const MOCK_KPIS: KPIs = {
  gmv: 12_400_000,
  arr: 1_488_000,
  avgFirstQuoteDelay: 73,
  artisanResponseRate: 81,
  avgRating: 4.3,
  artisanRetention: 62,
  nps: 47,
  anomaliesCount: { high: 3, medium: 7, low: 12 },
};

export default function DashboardPage() {
  const [kpis, setKpis] = useState<KPIs | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getKPIs()
      .then((data) => {
        if (!cancelled) {
          setKpis(data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          // Fall back to mock data when backend is unavailable
          setKpis(MOCK_KPIS);
          setError('Backend non disponible — données de démonstration');
          setLoading(false);
        }
      });
    return () => { cancelled = true; };
  }, []);

  return (
    <main className="flex-1">
      <Header
        title="Tableau de bord"
        subtitle="Vue d'ensemble — Hiraf Marketplace"
      />

      <div className="p-6 space-y-6">
        {/* Demo banner */}
        {error && (
          <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 text-sm text-amber-700">
            <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {error}
          </div>
        )}

        {/* KPI Section */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-gray-800">
              Indicateurs clés de performance
            </h3>
            <span className="text-xs text-gray-400">
              Mis à jour ·{' '}
              {new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
          <KPIGrid data={kpis ?? undefined} loading={loading} />
        </section>

        {/* Quick summary */}
        {kpis && !loading && (
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Anomalies summary */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
              <h4 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <svg className="w-4 h-4 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.07 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
                Anomalies par niveau
              </h4>
              <div className="space-y-3">
                {[
                  { label: 'Critique', count: kpis.anomaliesCount.high, color: 'bg-red-500', text: 'text-red-700', bg: 'bg-red-50' },
                  { label: 'Moyen', count: kpis.anomaliesCount.medium, color: 'bg-orange-400', text: 'text-orange-700', bg: 'bg-orange-50' },
                  { label: 'Faible', count: kpis.anomaliesCount.low, color: 'bg-yellow-400', text: 'text-yellow-700', bg: 'bg-yellow-50' },
                ].map(({ label, count, color, text, bg }) => {
                  const total = kpis.anomaliesCount.high + kpis.anomaliesCount.medium + kpis.anomaliesCount.low;
                  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                  return (
                    <div key={label} className={`flex items-center justify-between p-3 rounded-lg ${bg}`}>
                      <div className="flex items-center gap-3 flex-1">
                        <span className={`text-sm font-medium ${text}`}>{label}</span>
                        <div className="flex-1 bg-white/60 rounded-full h-2">
                          <div className={`h-2 rounded-full ${color} transition-all`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                      <span className={`text-lg font-bold ml-4 ${text}`}>{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Performance snapshot */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
              <h4 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <svg className="w-4 h-4 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
                Santé de la plateforme
              </h4>
              <div className="space-y-3">
                {[
                  { label: 'Délai 1er devis < 24h', value: kpis.avgFirstQuoteDelay, target: 80, unit: '%' },
                  { label: 'Taux réponse artisan', value: kpis.artisanResponseRate, target: 85, unit: '%' },
                  { label: 'Rétention artisan', value: kpis.artisanRetention, target: 70, unit: '%' },
                ].map(({ label, value, target, unit }) => {
                  const ok = value >= target;
                  return (
                    <div key={label}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-gray-600">{label}</span>
                        <span className={`font-semibold ${ok ? 'text-green-600' : 'text-orange-600'}`}>
                          {value}{unit} / objectif {target}{unit}
                        </span>
                      </div>
                      <div className="w-full bg-gray-100 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full transition-all ${ok ? 'bg-green-500' : 'bg-orange-400'}`}
                          style={{ width: `${Math.min(value, 100)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
