'use client';

import { useState } from 'react';
import { Header } from '@/components/layout/Header';
import { Badge } from '@/components/ui/Badge';

interface Mission {
  id: string;
  metier: string;
  client_nom: string;
  artisan_nom: string;
  ville: string;
  montant_final: number;
  statut: 'pending' | 'in_progress' | 'completed' | 'disputed';
  date_debut: string | null;
  date_fin: string | null;
  escrow_statut: 'held' | 'released' | 'refunded' | null;
}

const MOCK_MISSIONS: Mission[] = [
  {
    id: 'MSN-4821',
    metier: 'Plombier',
    client_nom: 'Rachid Amrani',
    artisan_nom: 'Karim Benali',
    ville: 'Casablanca',
    montant_final: 850,
    statut: 'completed',
    date_debut: '2024-01-10',
    date_fin: '2024-01-12',
    escrow_statut: 'released',
  },
  {
    id: 'MSN-4830',
    metier: 'Électricien',
    client_nom: 'Nadia Chraibi',
    artisan_nom: 'Youssef Idrissi',
    ville: 'Casablanca',
    montant_final: 1200,
    statut: 'in_progress',
    date_debut: '2024-01-15',
    date_fin: null,
    escrow_statut: 'held',
  },
  {
    id: 'MSN-4799',
    metier: 'Peintre',
    client_nom: 'Ali Mansouri',
    artisan_nom: 'Fatima Ouali',
    ville: 'Marrakech',
    montant_final: 3200,
    statut: 'disputed',
    date_debut: '2024-01-08',
    date_fin: null,
    escrow_statut: 'held',
  },
  {
    id: 'MSN-4810',
    metier: 'Maçon',
    client_nom: 'Hamid Laasri',
    artisan_nom: 'Mohammed Tazi',
    ville: 'Rabat',
    montant_final: 5500,
    statut: 'completed',
    date_debut: '2024-01-05',
    date_fin: '2024-01-14',
    escrow_statut: 'released',
  },
  {
    id: 'MSN-4756',
    metier: 'Carreleur',
    client_nom: 'Samira Benhaj',
    artisan_nom: 'Said Lahrichi',
    ville: 'Tanger',
    montant_final: 2800,
    statut: 'completed',
    date_debut: '2023-12-20',
    date_fin: '2023-12-28',
    escrow_statut: 'released',
  },
  {
    id: 'MSN-4780',
    metier: 'Menuisier',
    client_nom: 'Mourad El Alami',
    artisan_nom: 'Omar Hachimi',
    ville: 'Fès',
    montant_final: 4100,
    statut: 'pending',
    date_debut: null,
    date_fin: null,
    escrow_statut: 'held',
  },
  {
    id: 'MSN-4802',
    metier: 'Climatisation',
    client_nom: 'Leila Mouhib',
    artisan_nom: 'Amine Berrada',
    ville: 'Agadir',
    montant_final: 1800,
    statut: 'in_progress',
    date_debut: '2024-01-14',
    date_fin: null,
    escrow_statut: 'held',
  },
  {
    id: 'MSN-4765',
    metier: 'Plombier',
    client_nom: 'Kamal Soussi',
    artisan_nom: 'Hassan Zouheir',
    ville: 'Marrakech',
    montant_final: 650,
    statut: 'completed',
    date_debut: '2024-01-03',
    date_fin: '2024-01-03',
    escrow_statut: 'released',
  },
];

const STATUT_CONFIG: Record<Mission['statut'], { label: string; variant: 'success' | 'warning' | 'danger' | 'default' }> = {
  pending: { label: 'En attente', variant: 'warning' },
  in_progress: { label: 'En cours', variant: 'default' },
  completed: { label: 'Terminée', variant: 'success' },
  disputed: { label: 'Litige', variant: 'danger' },
};

const ESCROW_CONFIG: Record<NonNullable<Mission['escrow_statut']>, { label: string; variant: 'success' | 'warning' | 'danger' | 'default' }> = {
  held: { label: 'Bloqué', variant: 'warning' },
  released: { label: 'Libéré', variant: 'success' },
  refunded: { label: 'Remboursé', variant: 'danger' },
};

export default function MissionsPage() {
  const [search, setSearch] = useState('');
  const [statutFilter, setStatutFilter] = useState('Tous');

  const filtered = MOCK_MISSIONS.filter((m) => {
    const term = search.toLowerCase();
    const matchesSearch =
      !term ||
      m.id.toLowerCase().includes(term) ||
      m.client_nom.toLowerCase().includes(term) ||
      m.artisan_nom.toLowerCase().includes(term) ||
      m.metier.toLowerCase().includes(term) ||
      m.ville.toLowerCase().includes(term);
    const matchesStatut = statutFilter === 'Tous' || m.statut === statutFilter;
    return matchesSearch && matchesStatut;
  });

  const gmv = MOCK_MISSIONS.reduce((s, m) => s + m.montant_final, 0);
  const completed = MOCK_MISSIONS.filter(m => m.statut === 'completed').length;
  const disputed = MOCK_MISSIONS.filter(m => m.statut === 'disputed').length;
  const heldEscrow = MOCK_MISSIONS.filter(m => m.escrow_statut === 'held').reduce((s, m) => s + m.montant_final, 0);

  function fmt(v: number) {
    return new Intl.NumberFormat('fr-MA', { style: 'currency', currency: 'MAD', maximumFractionDigits: 0 }).format(v);
  }

  return (
    <main className="flex-1">
      <Header title="Missions" subtitle="Suivi des missions actives et historique des prestations" />

      <div className="p-6 space-y-5">
        {/* Demo banner */}
        <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 text-sm text-amber-700">
          <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Données de démonstration — {MOCK_MISSIONS.length} missions
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'GMV total', value: fmt(gmv), color: 'text-blue-600' },
            { label: 'Terminées', value: completed, color: 'text-green-600' },
            { label: 'Litiges', value: disputed, color: 'text-red-600' },
            { label: 'Séquestre bloqué', value: fmt(heldEscrow), color: 'text-orange-600' },
          ].map(({ label, value, color }) => (
            <div key={label} className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
              <p className={`text-2xl font-bold ${color}`}>{value}</p>
              <p className="text-sm text-gray-500 mt-0.5">{label}</p>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 flex flex-wrap gap-4 items-center">
          <input
            type="text"
            placeholder="Rechercher mission, artisan, client…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <select
            value={statutFilter}
            onChange={(e) => setStatutFilter(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="Tous">Tous statuts</option>
            <option value="pending">En attente</option>
            <option value="in_progress">En cours</option>
            <option value="completed">Terminées</option>
            <option value="disputed">Litiges</option>
          </select>
          <span className="ml-auto text-sm text-gray-400">{filtered.length} mission{filtered.length > 1 ? 's' : ''}</span>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                {['ID', 'Métier', 'Client', 'Artisan', 'Ville', 'Montant', 'Statut', 'Séquestre', 'Dates'].map((h) => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((m) => {
                const sc = STATUT_CONFIG[m.statut];
                const ec = m.escrow_statut ? ESCROW_CONFIG[m.escrow_statut] : null;
                return (
                  <tr key={m.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs text-gray-500">{m.id}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full text-xs font-medium">
                        {m.metier}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-700">{m.client_nom}</td>
                    <td className="px-4 py-3 text-gray-700">{m.artisan_nom}</td>
                    <td className="px-4 py-3 text-gray-500">{m.ville}</td>
                    <td className="px-4 py-3 font-semibold text-gray-800">{fmt(m.montant_final)}</td>
                    <td className="px-4 py-3">
                      <Badge variant={sc.variant}>{sc.label}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      {ec ? <Badge variant={ec.variant}>{ec.label}</Badge> : <span className="text-gray-400">—</span>}
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500">
                      {m.date_debut
                        ? <span>{m.date_debut}{m.date_fin ? ` → ${m.date_fin}` : ' → …'}</span>
                        : <span className="italic text-gray-400">Non démarré</span>
                      }
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {filtered.length === 0 && (
            <div className="text-center py-10 text-gray-400 text-sm">
              Aucune mission ne correspond aux filtres sélectionnés.
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
