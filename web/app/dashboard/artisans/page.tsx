'use client';

import { useState } from 'react';
import { Header } from '@/components/layout/Header';
import { Badge } from '@/components/ui/Badge';

interface Artisan {
  id: string;
  nom: string;
  prenom: string;
  metier: string;
  ville: string;
  note_moyenne: number;
  nb_missions: number;
  cin_verified: boolean;
  disponibilite: boolean;
  tarif: number | null;
  bio_ia: string | null;
}

const MOCK_ARTISANS: Artisan[] = [
  {
    id: 'A-001',
    nom: 'Benali',
    prenom: 'Karim',
    metier: 'Plombier',
    ville: 'Casablanca',
    note_moyenne: 4.8,
    nb_missions: 47,
    cin_verified: true,
    disponibilite: true,
    tarif: 250,
    bio_ia: 'Spécialiste plomberie sanitaire et chauffage, 8 ans d\'expérience. Reconnu pour sa ponctualité et ses devis respectés.',
  },
  {
    id: 'A-002',
    nom: 'Idrissi',
    prenom: 'Youssef',
    metier: 'Électricien',
    ville: 'Casablanca',
    note_moyenne: 4.6,
    nb_missions: 32,
    cin_verified: true,
    disponibilite: true,
    tarif: 300,
    bio_ia: 'Électricien certifié, spécialisé dans les installations résidentielles et commerciales. Expertise domotique.',
  },
  {
    id: 'A-003',
    nom: 'Tazi',
    prenom: 'Mohammed',
    metier: 'Maçon',
    ville: 'Rabat',
    note_moyenne: 4.5,
    nb_missions: 28,
    cin_verified: true,
    disponibilite: false,
    tarif: 200,
    bio_ia: 'Expert en rénovation et construction, maîtrise des techniques traditionnelles et modernes.',
  },
  {
    id: 'A-004',
    nom: 'Ouali',
    prenom: 'Fatima',
    metier: 'Peintre',
    ville: 'Marrakech',
    note_moyenne: 4.9,
    nb_missions: 61,
    cin_verified: true,
    disponibilite: true,
    tarif: 180,
    bio_ia: 'Peintre décoratrice spécialisée tadelakt et finitions premium. Travaux livrés dans les délais.',
  },
  {
    id: 'A-005',
    nom: 'Hachimi',
    prenom: 'Omar',
    metier: 'Menuisier',
    ville: 'Fès',
    note_moyenne: 4.3,
    nb_missions: 19,
    cin_verified: true,
    disponibilite: true,
    tarif: 220,
    bio_ia: 'Menuisier artisanal spécialisé bois massif et cuisine sur mesure.',
  },
  {
    id: 'A-006',
    nom: 'Berrada',
    prenom: 'Amine',
    metier: 'Climatisation',
    ville: 'Agadir',
    note_moyenne: 4.7,
    nb_missions: 38,
    cin_verified: false,
    disponibilite: true,
    tarif: 350,
    bio_ia: null,
  },
  {
    id: 'A-007',
    nom: 'Lahrichi',
    prenom: 'Said',
    metier: 'Carreleur',
    ville: 'Tanger',
    note_moyenne: 4.4,
    nb_missions: 24,
    cin_verified: true,
    disponibilite: true,
    tarif: 190,
    bio_ia: 'Poseur de carrelage et marbre, spécialiste salles de bain et cuisines.',
  },
  {
    id: 'A-008',
    nom: 'Zouheir',
    prenom: 'Hassan',
    metier: 'Plombier',
    ville: 'Marrakech',
    note_moyenne: 3.8,
    nb_missions: 11,
    cin_verified: true,
    disponibilite: false,
    tarif: 200,
    bio_ia: null,
  },
];

const METIERS = ['Tous', 'Plombier', 'Électricien', 'Maçon', 'Peintre', 'Menuisier', 'Climatisation', 'Carreleur'];

export default function ArtisansPage() {
  const [search, setSearch] = useState('');
  const [metierFilter, setMetierFilter] = useState('Tous');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [disponibleOnly, setDisponibleOnly] = useState(false);

  const filtered = MOCK_ARTISANS.filter((a) => {
    const term = search.toLowerCase();
    const matchesSearch =
      !term ||
      a.nom.toLowerCase().includes(term) ||
      a.prenom.toLowerCase().includes(term) ||
      a.ville.toLowerCase().includes(term);
    const matchesMetier = metierFilter === 'Tous' || a.metier === metierFilter;
    const matchesVerified = !verifiedOnly || a.cin_verified;
    const matchesDisponible = !disponibleOnly || a.disponibilite;
    return matchesSearch && matchesMetier && matchesVerified && matchesDisponible;
  });

  function stars(note: number) {
    return '★'.repeat(Math.round(note)) + '☆'.repeat(5 - Math.round(note));
  }

  return (
    <main className="flex-1">
      <Header title="Artisans" subtitle="Gestion et suivi des artisans inscrits sur la plateforme" />

      <div className="p-6 space-y-5">
        {/* Demo banner */}
        <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 text-sm text-amber-700">
          <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Données de démonstration — {MOCK_ARTISANS.length} artisans
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'Total artisans', value: MOCK_ARTISANS.length, color: 'text-blue-600' },
            { label: 'CIN vérifiés', value: MOCK_ARTISANS.filter(a => a.cin_verified).length, color: 'text-green-600' },
            { label: 'Disponibles', value: MOCK_ARTISANS.filter(a => a.disponibilite).length, color: 'text-emerald-600' },
            { label: 'Note moy.', value: (MOCK_ARTISANS.reduce((s, a) => s + a.note_moyenne, 0) / MOCK_ARTISANS.length).toFixed(1) + '/5', color: 'text-yellow-600' },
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
            placeholder="Rechercher par nom ou ville…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <select
            value={metierFilter}
            onChange={(e) => setMetierFilter(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {METIERS.map((m) => <option key={m}>{m}</option>)}
          </select>
          <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
            <input type="checkbox" checked={verifiedOnly} onChange={(e) => setVerifiedOnly(e.target.checked)} className="rounded" />
            CIN vérifié seulement
          </label>
          <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
            <input type="checkbox" checked={disponibleOnly} onChange={(e) => setDisponibleOnly(e.target.checked)} className="rounded" />
            Disponibles seulement
          </label>
          <span className="ml-auto text-sm text-gray-400">{filtered.length} résultat{filtered.length > 1 ? 's' : ''}</span>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                {['Artisan', 'Métier', 'Ville', 'Note', 'Missions', 'Tarif/h', 'CIN', 'Statut'].map((h) => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((a) => (
                <tr key={a.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3">
                    <div>
                      <p className="font-medium text-gray-900">{a.prenom} {a.nom}</p>
                      {a.bio_ia && (
                        <p className="text-xs text-gray-400 truncate max-w-xs mt-0.5">{a.bio_ia.substring(0, 60)}…</p>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full text-xs font-medium">
                      {a.metier}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{a.ville}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <span className="text-yellow-500 text-xs">{stars(a.note_moyenne)}</span>
                      <span className="font-semibold text-gray-800">{a.note_moyenne}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-700 font-medium">{a.nb_missions}</td>
                  <td className="px-4 py-3 text-gray-600">{a.tarif ? `${a.tarif} MAD` : '—'}</td>
                  <td className="px-4 py-3">
                    <Badge variant={a.cin_verified ? 'success' : 'warning'}>
                      {a.cin_verified ? 'Vérifié' : 'En attente'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={a.disponibilite ? 'success' : 'default'}>
                      {a.disponibilite ? 'Disponible' : 'Indisponible'}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filtered.length === 0 && (
            <div className="text-center py-10 text-gray-400 text-sm">
              Aucun artisan ne correspond aux filtres sélectionnés.
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
