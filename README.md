# Hiraf حِرَف — Marketplace d'Artisans au Maghreb

Plateforme de mise en relation entre artisans qualifiés et particuliers au Maroc et en Algérie.
Inspiré de Thumbtack (USA) et Bark.com (UK).

---

## 🚀 Lancer l'application en local

### Prérequis

| Outil | Version |
|-------|---------|
| [Docker Desktop](https://www.docker.com/products/docker-desktop/) | ≥ 24 |
| [Docker Compose](https://docs.docker.com/compose/) | ≥ 2.20 (inclus avec Docker Desktop) |
| **OU** Node.js | ≥ 20 (pour le mode sans Docker) |

---

### ▶️ Option 1 — Docker (recommandé, 1 commande)

```bash
# Cloner le repo
git clone https://github.com/sachbar55/nexa.git
cd nexa

# Lancer tous les services (DB + Backend + Web)
docker-compose up --build
```

Attendre ~2-3 minutes pour la première compilation, puis ouvrir :

| Service | URL |
|---------|-----|
| 🌐 **Dashboard Web** | http://localhost:3000 |
| 🔌 **API Backend** | http://localhost:3001 |
| 🩺 **Health check** | http://localhost:3001/health |

Pour arrêter : `docker-compose down`  
Pour arrêter et supprimer les données : `docker-compose down -v`

---

### ▶️ Option 2 — Sans Docker (Node.js + PostgreSQL local)

#### 1. Installer PostgreSQL

```bash
# macOS
brew install postgresql@15 && brew services start postgresql@15

# Ubuntu / Debian
sudo apt install postgresql-15
sudo systemctl start postgresql
```

#### 2. Créer la base de données

```bash
psql -U postgres -c "CREATE DATABASE hiraf_db;"
psql -U postgres -c "CREATE USER hiraf WITH PASSWORD 'hiraf_local';"
psql -U postgres -c "GRANT ALL PRIVILEGES ON DATABASE hiraf_db TO hiraf;"
```

#### 3. Initialiser le schéma et les données

```bash
psql -U hiraf -d hiraf_db -f backend/migrations/001_initial_schema.sql
psql -U hiraf -d hiraf_db -f backend/seed.sql
```

#### 4. Lancer le backend

```bash
cd backend
cp .env.example .env     # déjà configuré pour le dev local
npm install
npm run dev              # démarre sur http://localhost:3001
```

#### 5. Lancer le frontend (nouveau terminal)

```bash
cd web
cp .env.example .env.local
npm install
npm run dev              # démarre sur http://localhost:3000
```

---

## 🗂️ Structure du projet

```
hiraf/
├── backend/              # API Node.js + Express + PostgreSQL
│   ├── src/
│   │   ├── routes/       # Endpoints REST
│   │   ├── models/       # Requêtes DB (pg)
│   │   ├── middleware/   # Auth JWT, erreurs, logs
│   │   └── server.js     # Point d'entrée
│   ├── migrations/       # Schéma PostgreSQL
│   ├── seed.sql          # Données de démonstration
│   └── Dockerfile
├── web/                  # Dashboard Admin Next.js 14
│   ├── app/
│   │   └── dashboard/    # Pages admin
│   ├── components/       # Composants UI réutilisables
│   ├── lib/              # Client API, types TypeScript
│   └── Dockerfile
├── ai/                   # Moteur IA Python (FastAPI)
│   ├── modules/          # NLP, zones blanches, anomalies, profils
│   └── api/main.py       # API FastAPI
└── docker-compose.yml
```

---

## 🔌 API Reference

### Authentification

| Méthode | Route | Description |
|---------|-------|-------------|
| POST | `/api/auth/register` | Inscription client ou artisan |
| POST | `/api/auth/login` | Connexion → retourne JWT |
| POST | `/api/auth/verify-cin` | Upload CIN pour artisans |

### Demandes & Devis

| Méthode | Route | Description |
|---------|-------|-------------|
| POST | `/api/requests` | Créer une demande de service |
| GET | `/api/requests` | Lister les demandes |
| GET | `/api/requests/:id/quotes` | Devis pour une demande |
| POST | `/api/quotes` | Envoyer un devis (artisan) |

### Missions & Paiements

| Méthode | Route | Description |
|---------|-------|-------------|
| POST | `/api/missions/:id/accept` | Accepter un devis → créer mission |
| POST | `/api/payments/escrow` | Bloquer le paiement en séquestre |
| POST | `/api/payments/release` | Libérer le paiement après validation |
| POST | `/api/reviews` | Laisser un avis |

### Administration (DEMO_MODE=true : sans auth)

| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/api/admin/dashboard/kpis` | Métriques temps réel |
| GET | `/api/admin/anomalies` | Liste des anomalies détectées |
| GET | `/api/admin/whitespace` | Zones sans couverture artisan |
| GET | `/api/admin/analytics/emerging-services` | Services émergents |

---

## 🔐 Comptes de démonstration

> Mot de passe pour tous les comptes : **`Admin123!`**

| Email | Rôle |
|-------|------|
| `admin@hiraf.ma` | Admin |
| `karim.benali@demo.hiraf.ma` | Artisan (Plombier, Casablanca) |
| `rachid.amrani@demo.hiraf.ma` | Client (Casablanca) |

### Obtenir un token JWT

```bash
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@hiraf.ma","password":"Admin123!"}'
```

---

## 🛠️ Développement

### Variables d'environnement

**Backend** (`backend/.env`) :
```env
DATABASE_URL=postgresql://hiraf:hiraf_local@localhost:5432/hiraf_db
JWT_SECRET=local-dev-secret-change-in-production
PORT=3001
NODE_ENV=development
ALLOWED_ORIGINS=http://localhost:3000
DEMO_MODE=true        # désactive l'auth JWT pour les routes admin
```

**Web** (`web/.env.local`) :
```env
NEXT_PUBLIC_API_URL=http://localhost:3001
BACKEND_URL=http://localhost:3001
```

### Tests

```bash
# Backend
cd backend && npm test

# AI (Python)
cd ai && pip install -r requirements.txt && pytest
```

### Lancer le moteur IA séparément

```bash
cd ai
pip install -r requirements.txt
uvicorn api.main:app --reload --port 8000
# Docs: http://localhost:8000/docs
```

---

## 🏗️ Architecture

```
Browser
  │
  ▼
Next.js (port 3000)          ← Dashboard admin
  │  /api/* proxy
  ▼
Express API (port 3001)       ← REST API
  │
  ▼
PostgreSQL (port 5432)        ← Base de données
  
FastAPI AI (port 8000)        ← Moteur IA (optionnel)
```

---

## 📊 Fonctionnalités du Dashboard

| Page | Contenu |
|------|---------|
| `/dashboard` | KPIs : GMV, taux réponse, note moyenne, anomalies |
| `/dashboard/anomalies` | Surveillance en temps réel des incidents |
| `/dashboard/whitespace` | Cartographie des zones non couvertes |
| `/dashboard/analytics` | Top 10 services émergents |
| `/dashboard/artisans` | Liste et gestion des artisans |
| `/dashboard/missions` | Suivi des missions actives |

> **Mode démo** : si le backend n'est pas disponible, toutes les pages affichent des données de démonstration réalistes.

---

## 🗺️ Roadmap

- **Sprint 1** ✅ Infrastructure + Auth + Profils (base 200 artisans)
- **Sprint 2** 🚧 Marketplace complet (demande → devis → sélection)
- **Sprint 3** ⏳ Paiement CMI + 4 modules IA
- **Sprint 4** ⏳ Lancement public Maroc

---

## 📄 Licence

Confidentiel — Projet Hiraf © 2024
