'use client';

import { useEffect, useState } from 'react';
import { Header } from '@/components/layout/Header';
import { AnomalyTable } from '@/components/dashboard/AnomalyTable';
import { getAnomalies } from '@/lib/api';
import type { Anomaly } from '@/lib/types';

const MOCK_ANOMALIES: Anomaly[] = [
  {
    id: 'A-001',
    type: 'Devis sans réponse',
    niveau: 'high',
    mission_id: 'MSN-4821',
    detail: 'Artisan n\'a pas répondu à 3 demandes consécutives depuis 48h',
    action: 'Contacter artisan',
    date_detection: '2024-01-15T09:30:00Z',
    resolved: false,
  },
  {
    id: 'A-002',
    type: 'Note anormalement basse',
    niveau: 'high',
    mission_id: 'MSN-4756',
    detail: 'Note 1.5/5 reçue après mission plomberie — client insatisfait',
    action: 'Investiguer mission',
    date_detection: '2024-01-15T08:15:00Z',
    resolved: false,
  },
  {
    id: 'A-003',
    type: 'Paiement bloqué',
    niveau: 'high',
    mission_id: 'MSN-4799',
    detail: 'Transaction en attente depuis plus de 72h — possible litige',
    action: 'Vérifier paiement',
    date_detection: '2024-01-14T16:45:00Z',
    resolved: false,
  },
  {
    id: 'A-004',
    type: 'Artisan inactif',
    niveau: 'medium',
    mission_id: undefined,
    detail: 'Artisan sans mission depuis 21 jours — risque de désengagement',
    action: 'Relancer artisan',
    date_detection: '2024-01-15T07:00:00Z',
    resolved: false,
  },
  {
    id: 'A-005',
    type: 'Délai devis dépassé',
    niveau: 'medium',
    mission_id: 'MSN-4830',
    detail: '1er devis reçu après 36h (objectif < 24h)',
    action: 'Ajuster matching',
    date_detection: '2024-01-15T06:20:00Z',
    resolved: false,
  },
  {
    id: 'A-006',
    type: 'Zone non couverte',
    niveau: 'medium',
    mission_id: undefined,
    detail: '8 demandes plomberie à Témara sans artisan disponible cette semaine',
    action: 'Recruter plombiers',
    date_detection: '2024-01-14T14:00:00Z',
    resolved: false,
  },
  {
    id: 'A-007',
    type: 'Profil incomplet',
    niveau: 'medium',
    mission_id: undefined,
    detail: '14 artisans avec profil < 60% de complétion — impact sur visibilité',
    action: 'Notifier artisans',
    date_detection: '2024-01-14T10:30:00Z',
    resolved: false,
  },
  {
    id: 'A-008',
    type: 'Taux annulation élevé',
    niveau: 'medium',
    mission_id: 'MSN-4810',
    detail: 'Artisan a annulé 3 missions ce mois — taux 30% vs moyenne 5%',
    action: 'Avertir artisan',
    date_detection: '2024-01-14T09:15:00Z',
    resolved: false,
  },
  {
    id: 'A-009',
    type: 'Client sans retour',
    niveau: 'low',
    mission_id: 'MSN-4780',
    detail: 'Mission terminée il y a 5 jours — client n\'a pas laissé de note',
    action: 'Relancer client',
    date_detection: '2024-01-15T05:00:00Z',
    resolved: false,
  },
  {
    id: 'A-010',
    type: 'Photo manquante',
    niveau: 'low',
    mission_id: 'MSN-4765',
    detail: 'Mission terminée sans photos avant/après requises',
    action: 'Demander photos',
    date_detection: '2024-01-13T20:00:00Z',
    resolved: false,
  },
  {
    id: 'A-011',
    type: 'Devis sans réponse',
    niveau: 'low',
    mission_id: 'MSN-4802',
    detail: 'Client n\'a pas accepté/refusé le devis depuis 18h',
    action: 'Relancer client',
    date_detection: '2024-01-13T15:30:00Z',
    resolved: false,
  },
  {
    id: 'A-012',
    type: 'Données géoloc manquantes',
    niveau: 'low',
    mission_id: undefined,
    detail: '6 artisans sans coordonnées GPS précises — affecte le matching',
    action: 'Mettre à jour profils',
    date_detection: '2024-01-12T12:00:00Z',
    resolved: true,
  },
];

export default function AnomaliesPage() {
  const [anomalies, setAnomalies] = useState<Anomaly[]>([]);
  const [loading, setLoading] = useState(true);
  const [usingMock, setUsingMock] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getAnomalies()
      .then((data) => {
        if (!cancelled) {
          setAnomalies(data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAnomalies(MOCK_ANOMALIES);
          setUsingMock(true);
          setLoading(false);
        }
      });
    return () => { cancelled = true; };
  }, []);

  const counts = anomalies.reduce(
    (acc, a) => {
      if (!a.resolved) acc[a.niveau]++;
      return acc;
    },
    { high: 0, medium: 0, low: 0 }
  );

  return (
    <main className="flex-1">
      <Header
        title="Anomalies"
        subtitle="Surveillance et gestion des incidents — Hiraf"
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

        {/* Summary counters */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'Critiques', count: counts.high, color: 'border-red-300 bg-red-50', text: 'text-red-700', dot: 'bg-red-500' },
            { label: 'Moyennes', count: counts.medium, color: 'border-orange-300 bg-orange-50', text: 'text-orange-700', dot: 'bg-orange-400' },
            { label: 'Faibles', count: counts.low, color: 'border-yellow-300 bg-yellow-50', text: 'text-yellow-700', dot: 'bg-yellow-400' },
          ].map(({ label, count, color, text, dot }) => (
            <div key={label} className={`rounded-xl border p-4 ${color}`}>
              <div className="flex items-center gap-2 mb-1">
                <span className={`w-2 h-2 rounded-full ${dot}`} />
                <span className={`text-sm font-medium ${text}`}>{label}</span>
              </div>
              <p className={`text-3xl font-bold ${text}`}>{count}</p>
            </div>
          ))}
        </div>

        <AnomalyTable anomalies={anomalies} loading={loading} />
      </div>
    </main>
  );
}
