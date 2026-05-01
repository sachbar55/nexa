'use client';

import { useEffect, useState } from 'react';
import { Header } from '@/components/layout/Header';
import { WhitespaceMap } from '@/components/dashboard/WhitespaceMap';
import { getWhitespaceZones } from '@/lib/api';
import type { WhitespaceZone } from '@/lib/types';

const MOCK_ZONES: WhitespaceZone[] = [
  // Casablanca
  { city: 'Casablanca', quartier: 'Hay Mohammadi', metier: 'Plombier', demand_count: 45, response_rate: 18 },
  { city: 'Casablanca', quartier: 'Sidi Bernoussi', metier: 'Électricien', demand_count: 38, response_rate: 22 },
  { city: 'Casablanca', quartier: 'Ain Chock', metier: 'Climatisation', demand_count: 29, response_rate: 35 },
  { city: 'Casablanca', quartier: 'Maarif', metier: 'Menuisier', demand_count: 21, response_rate: 64 },
  { city: 'Casablanca', quartier: 'Anfa', metier: 'Peintre', demand_count: 17, response_rate: 78 },
  // Rabat
  { city: 'Rabat', quartier: 'Agdal', metier: 'Plombier', demand_count: 32, response_rate: 42 },
  { city: 'Rabat', quartier: 'Youssoufia', metier: 'Électricien', demand_count: 28, response_rate: 31 },
  { city: 'Rabat', quartier: 'Hay Riad', metier: 'Climatisation', demand_count: 24, response_rate: 55 },
  // Marrakech
  { city: 'Marrakech', quartier: 'Gueliz', metier: 'Plombier', demand_count: 41, response_rate: 15 },
  { city: 'Marrakech', quartier: 'Médina', metier: 'Maçon', demand_count: 36, response_rate: 25 },
  { city: 'Marrakech', quartier: 'Palmeraie', metier: 'Peintre', demand_count: 19, response_rate: 72 },
  // Fès
  { city: 'Fès', quartier: 'Médina', metier: 'Menuisier', demand_count: 27, response_rate: 28 },
  { city: 'Fès', quartier: 'Narjiss', metier: 'Électricien', demand_count: 22, response_rate: 45 },
  { city: 'Fès', quartier: 'Saiss', metier: 'Plombier', demand_count: 31, response_rate: 20 },
  // Tanger
  { city: 'Tanger', metier: 'Plombier', demand_count: 35, response_rate: 30 },
  { city: 'Tanger', metier: 'Électricien', demand_count: 29, response_rate: 38 },
  { city: 'Tanger', metier: 'Carreleur', demand_count: 18, response_rate: 60 },
  // Agadir
  { city: 'Agadir', metier: 'Climatisation', demand_count: 43, response_rate: 12 },
  { city: 'Agadir', metier: 'Plombier', demand_count: 26, response_rate: 48 },
  // Meknès
  { city: 'Meknès', metier: 'Maçon', demand_count: 20, response_rate: 55 },
  { city: 'Meknès', metier: 'Plombier', demand_count: 24, response_rate: 40 },
  // Témara
  { city: 'Témara', metier: 'Plombier', demand_count: 33, response_rate: 17 },
  { city: 'Témara', metier: 'Électricien', demand_count: 25, response_rate: 33 },
  // Oujda
  { city: 'Oujda', metier: 'Plombier', demand_count: 30, response_rate: 22 },
  { city: 'Oujda', metier: 'Électricien', demand_count: 20, response_rate: 50 },
];

export default function WhitespacePage() {
  const [zones, setZones] = useState<WhitespaceZone[]>([]);
  const [loading, setLoading] = useState(true);
  const [usingMock, setUsingMock] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getWhitespaceZones()
      .then((data) => {
        if (!cancelled) {
          setZones(data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setZones(MOCK_ZONES);
          setUsingMock(true);
          setLoading(false);
        }
      });
    return () => { cancelled = true; };
  }, []);

  return (
    <main className="flex-1">
      <Header
        title="Zones Blanches"
        subtitle="Cartographie de la demande non satisfaite par ville et métier"
      />

      <div className="p-6 space-y-5">
        {usingMock && (
          <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 text-sm text-amber-700">
            <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Backend non disponible — données de démonstration
          </div>
        )}

        {/* Summary stat */}
        {!loading && zones.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              {
                label: 'Zones critiques',
                value: zones.filter((z) => z.response_rate < 20).length,
                color: 'text-red-600',
                bg: 'bg-red-50 border-red-200',
              },
              {
                label: 'Zones à risque',
                value: zones.filter((z) => z.response_rate >= 20 && z.response_rate < 40).length,
                color: 'text-orange-600',
                bg: 'bg-orange-50 border-orange-200',
              },
              {
                label: 'Zones modérées',
                value: zones.filter((z) => z.response_rate >= 40 && z.response_rate < 70).length,
                color: 'text-yellow-600',
                bg: 'bg-yellow-50 border-yellow-200',
              },
              {
                label: 'Zones couvertes',
                value: zones.filter((z) => z.response_rate >= 70).length,
                color: 'text-green-600',
                bg: 'bg-green-50 border-green-200',
              },
            ].map(({ label, value, color, bg }) => (
              <div key={label} className={`rounded-xl border p-4 ${bg}`}>
                <p className={`text-2xl font-bold ${color}`}>{value}</p>
                <p className={`text-sm font-medium ${color} opacity-80`}>{label}</p>
              </div>
            ))}
          </div>
        )}

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
          <WhitespaceMap zones={zones} loading={loading} />
        </div>
      </div>
    </main>
  );
}
