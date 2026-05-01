'use client';

import { useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import type { Anomaly } from '@/lib/types';

interface AnomalyTableProps {
  anomalies: Anomaly[];
  loading?: boolean;
}

const NIVEAU_LABELS: Record<string, string> = {
  high: 'Critique',
  medium: 'Moyen',
  low: 'Faible',
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function AnomalyTable({ anomalies, loading = false }: AnomalyTableProps) {
  const [filterNiveau, setFilterNiveau] = useState<'all' | 'high' | 'medium' | 'low'>('all');
  const [sortDesc, setSortDesc] = useState(true);

  const filtered = anomalies
    .filter((a) => filterNiveau === 'all' || a.niveau === filterNiveau)
    .sort((a, b) => {
      const diff =
        new Date(a.date_detection).getTime() - new Date(b.date_detection).getTime();
      return sortDesc ? -diff : diff;
    });

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-gray-700 mr-1">Filtrer :</span>
          {(['all', 'high', 'medium', 'low'] as const).map((level) => (
            <Button
              key={level}
              size="sm"
              variant={filterNiveau === level ? 'primary' : 'secondary'}
              onClick={() => setFilterNiveau(level)}
            >
              {level === 'all' ? 'Tous' : NIVEAU_LABELS[level]}
            </Button>
          ))}
        </div>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => setSortDesc((p) => !p)}
        >
          <svg className="w-4 h-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12" />
          </svg>
          Date {sortDesc ? '↓' : '↑'}
        </Button>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 text-left">
              <th className="px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Type</th>
              <th className="px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Niveau</th>
              <th className="px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Mission</th>
              <th className="px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider w-1/3">Détail</th>
              <th className="px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Action</th>
              <th className="px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap">Date détection</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading
              ? Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    {Array.from({ length: 6 }).map((__, j) => (
                      <td key={j} className="px-5 py-4">
                        <div className="h-4 bg-gray-200 rounded w-3/4" />
                      </td>
                    ))}
                  </tr>
                ))
              : filtered.map((anomaly) => (
                  <tr
                    key={anomaly.id}
                    className={`hover:bg-gray-50 transition-colors ${
                      anomaly.resolved ? 'opacity-50' : ''
                    }`}
                  >
                    <td className="px-5 py-4 font-medium text-gray-800">{anomaly.type}</td>
                    <td className="px-5 py-4">
                      <Badge variant={anomaly.niveau}>
                        {NIVEAU_LABELS[anomaly.niveau]}
                      </Badge>
                    </td>
                    <td className="px-5 py-4 text-gray-500 font-mono text-xs">
                      {anomaly.mission_id ?? '—'}
                    </td>
                    <td className="px-5 py-4 text-gray-600 max-w-xs">{anomaly.detail}</td>
                    <td className="px-5 py-4">
                      <span className="inline-flex items-center gap-1 text-blue-600 text-xs font-medium hover:text-blue-800 cursor-pointer">
                        {anomaly.action}
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </span>
                    </td>
                    <td className="px-5 py-4 text-gray-500 whitespace-nowrap">
                      {formatDate(anomaly.date_detection)}
                    </td>
                  </tr>
                ))}
            {!loading && filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-10 text-center text-gray-400">
                  Aucune anomalie trouvée
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Footer count */}
      {!loading && (
        <div className="px-5 py-3 border-t border-gray-100 bg-gray-50 text-xs text-gray-500">
          {filtered.length} anomalie{filtered.length !== 1 ? 's' : ''}
          {filterNiveau !== 'all' && ` · filtrées par ${NIVEAU_LABELS[filterNiveau]}`}
        </div>
      )}
    </div>
  );
}
