'use client';

import { useEffect, useState } from 'react';
import { Header } from '@/components/layout/Header';
import { EmergingServicesChart } from '@/components/dashboard/EmergingServicesChart';
import { getEmergingServices } from '@/lib/api';
import type { EmergingService } from '@/lib/types';

const MOCK_SERVICES: EmergingService[] = [
  { service: 'Technicien solaire (panneaux PV)', mention_count: 284, action: 'Recruter en priorité' },
  { service: 'Climatisation réversible', mention_count: 241, action: 'Développer réseau' },
  { service: 'Smart Home / Domotique', mention_count: 198, action: 'Former artisans' },
  { service: 'Entretien chauffe-eau solaire', mention_count: 176, action: 'Recruter' },
  { service: 'Isolation thermique', mention_count: 163, action: 'Promouvoir' },
  { service: 'Rénovation salle de bain', mention_count: 152, action: 'Développer' },
  { service: 'Peinture décorative (tadelakt)', mention_count: 134, action: 'Promouvoir' },
  { service: 'Vidéosurveillance', mention_count: 121, action: 'Former artisans' },
  { service: 'Serrurerie haute sécurité', mention_count: 108, action: 'Observer' },
  { service: 'Jardinage & paysagisme', mention_count: 97, action: 'Observer' },
];

export default function AnalyticsPage() {
  const [services, setServices] = useState<EmergingService[]>([]);
  const [loading, setLoading] = useState(true);
  const [usingMock, setUsingMock] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getEmergingServices()
      .then((data) => {
        if (!cancelled) {
          setServices(data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setServices(MOCK_SERVICES);
          setUsingMock(true);
          setLoading(false);
        }
      });
    return () => { cancelled = true; };
  }, []);

  const totalMentions = services.reduce((sum, s) => sum + s.mention_count, 0);

  return (
    <main className="flex-1">
      <Header
        title="Analytics"
        subtitle="Services émergents et tendances du marché"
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

        {/* Summary */}
        {!loading && services.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
              <p className="text-sm text-gray-500 mb-1">Services analysés</p>
              <p className="text-2xl font-bold text-gray-900">{services.length}</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
              <p className="text-sm text-gray-500 mb-1">Total mentions</p>
              <p className="text-2xl font-bold text-blue-600">{totalMentions.toLocaleString('fr-FR')}</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
              <p className="text-sm text-gray-500 mb-1">Service #1</p>
              <p className="text-lg font-bold text-gray-900 truncate">
                {services[0]?.service.split('(')[0].trim()}
              </p>
            </div>
          </div>
        )}

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-base font-semibold text-gray-800">
                Top 10 services émergents
              </h3>
              <p className="text-sm text-gray-500 mt-0.5">
                Basé sur l&apos;analyse des demandes et recherches utilisateurs
              </p>
            </div>
            <span className="text-xs text-gray-400 bg-gray-100 px-2 py-1 rounded-md">
              Derniers 30 jours
            </span>
          </div>
          <EmergingServicesChart services={services} loading={loading} />
        </div>

        {/* Insight cards */}
        {!loading && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              {
                icon: '🌱',
                title: 'Opportunité forte',
                desc: 'Le solaire et la domotique représentent 30% des mentions — marché sous-serviced',
                color: 'border-green-200 bg-green-50',
                textColor: 'text-green-800',
              },
              {
                icon: '📢',
                title: 'Action recommandée',
                desc: 'Recruter 25 techniciens solaires dans les grandes villes avant l\'été',
                color: 'border-blue-200 bg-blue-50',
                textColor: 'text-blue-800',
              },
              {
                icon: '🎓',
                title: 'Formation prioritaire',
                desc: 'Former les électriciens existants à la domotique et la vidéosurveillance',
                color: 'border-purple-200 bg-purple-50',
                textColor: 'text-purple-800',
              },
            ].map(({ icon, title, desc, color, textColor }) => (
              <div key={title} className={`rounded-xl border p-5 ${color}`}>
                <p className="text-2xl mb-2">{icon}</p>
                <h4 className={`font-semibold text-sm mb-1 ${textColor}`}>{title}</h4>
                <p className={`text-sm ${textColor} opacity-80`}>{desc}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
