'use client';

import { useState } from 'react';
import type { WhitespaceZone } from '@/lib/types';

interface WhitespaceMapProps {
  zones: WhitespaceZone[];
  loading?: boolean;
}

const METIERS = ['Tous', 'Plombier', 'Électricien', 'Menuisier', 'Peintre', 'Maçon', 'Carreleur', 'Climatisation'];

function intensityClass(rate: number): string {
  if (rate < 20) return 'bg-red-600 text-white';
  if (rate < 40) return 'bg-red-400 text-white';
  if (rate < 60) return 'bg-orange-300 text-gray-900';
  if (rate < 80) return 'bg-yellow-200 text-gray-800';
  return 'bg-green-100 text-gray-700';
}

function priorityLabel(rate: number): string {
  if (rate < 20) return 'Critique';
  if (rate < 40) return 'Élevée';
  if (rate < 60) return 'Modérée';
  if (rate < 80) return 'Faible';
  return 'Couverte';
}

export function WhitespaceMap({ zones, loading = false }: WhitespaceMapProps) {
  const [selectedMetier, setSelectedMetier] = useState('Tous');

  const filtered = zones.filter(
    (z) => selectedMetier === 'Tous' || z.metier.toLowerCase() === selectedMetier.toLowerCase()
  );

  const priorityZones = [...filtered]
    .sort((a, b) => a.response_rate - b.response_rate)
    .slice(0, 8);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-10 bg-gray-200 rounded animate-pulse w-3/4" />
        <div className="grid grid-cols-4 gap-3">
          {Array.from({ length: 16 }).map((_, i) => (
            <div key={i} className="h-20 bg-gray-200 rounded-lg animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Filter */}
      <div className="flex flex-wrap gap-2">
        {METIERS.map((m) => (
          <button
            key={m}
            onClick={() => setSelectedMetier(m)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              selectedMetier === m
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {m}
          </button>
        ))}
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 text-xs text-gray-600">
        <span className="font-medium">Couverture :</span>
        {[
          { label: 'Critique (<20%)', cls: 'bg-red-600' },
          { label: 'Élevée (<40%)', cls: 'bg-red-400' },
          { label: 'Modérée (<60%)', cls: 'bg-orange-300' },
          { label: 'Faible (<80%)', cls: 'bg-yellow-200 border border-yellow-300' },
          { label: 'Couverte', cls: 'bg-green-100 border border-green-300' },
        ].map(({ label, cls }) => (
          <span key={label} className="flex items-center gap-1">
            <span className={`w-3 h-3 rounded-sm inline-block ${cls}`} />
            {label}
          </span>
        ))}
      </div>

      {/* Heatmap grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
        {filtered.map((zone, idx) => (
          <div
            key={`${zone.city}-${zone.quartier ?? ''}-${zone.metier}-${idx}`}
            className={`rounded-lg p-3 cursor-pointer transition-transform hover:scale-105 ${intensityClass(zone.response_rate)}`}
            title={`${zone.city}${zone.quartier ? ` · ${zone.quartier}` : ''} — ${zone.metier}: ${zone.response_rate}% couvert`}
          >
            <p className="font-semibold text-sm leading-tight truncate">
              {zone.city}
            </p>
            {zone.quartier && (
              <p className="text-xs opacity-80 truncate">{zone.quartier}</p>
            )}
            <p className="text-xs opacity-70 mt-1 truncate">{zone.metier}</p>
            <p className="text-lg font-bold mt-1">{zone.response_rate}%</p>
            <p className="text-xs opacity-80">{zone.demand_count} demandes</p>
          </div>
        ))}
        {filtered.length === 0 && (
          <p className="col-span-full text-center text-gray-400 py-8">
            Aucune zone trouvée pour ce filtre
          </p>
        )}
      </div>

      {/* Priority recruitment list */}
      <div>
        <h3 className="text-base font-semibold text-gray-800 mb-3 flex items-center gap-2">
          <svg className="w-4 h-4 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.07 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
          Priorité de recrutement
        </h3>
        <div className="overflow-hidden rounded-lg border border-gray-200">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-left">
                <th className="px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">#</th>
                <th className="px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Ville</th>
                <th className="px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Métier</th>
                <th className="px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Demandes</th>
                <th className="px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Couverture</th>
                <th className="px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Priorité</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {priorityZones.map((zone, i) => (
                <tr key={i} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-400 font-medium">{i + 1}</td>
                  <td className="px-4 py-3 font-medium text-gray-800">
                    {zone.city}{zone.quartier && <span className="text-gray-400"> · {zone.quartier}</span>}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{zone.metier}</td>
                  <td className="px-4 py-3 text-gray-600">{zone.demand_count}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-gray-200 rounded-full h-1.5 max-w-20">
                        <div
                          className={`h-1.5 rounded-full ${zone.response_rate < 40 ? 'bg-red-500' : zone.response_rate < 70 ? 'bg-orange-400' : 'bg-green-500'}`}
                          style={{ width: `${zone.response_rate}%` }}
                        />
                      </div>
                      <span className="text-gray-600 text-xs">{zone.response_rate}%</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                      zone.response_rate < 20 ? 'bg-red-100 text-red-700' :
                      zone.response_rate < 40 ? 'bg-orange-100 text-orange-700' :
                      zone.response_rate < 60 ? 'bg-yellow-100 text-yellow-700' :
                      'bg-gray-100 text-gray-600'
                    }`}>
                      {priorityLabel(zone.response_rate)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
