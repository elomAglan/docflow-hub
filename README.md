# DocFlow Hub

[![CI](https://github.com/elomAglan/docflow-hub/actions/workflows/ci.yml/badge.svg)](https://github.com/elomAglan/docflow-hub/actions/workflows/ci.yml)
[![CodeQL](https://github.com/elomAglan/docflow-hub/actions/workflows/codeql.yml/badge.svg)](https://github.com/elomAglan/docflow-hub/actions/workflows/codeql.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Interface web de **DocFlow**, une plateforme de gestion documentaire multi-entreprises :
documents, catégories, départements, espace privé, corbeille, archives, journal d'audit, rôles et abonnements.

L'API se trouve dans le dépôt [Docflow_Backend](https://github.com/elomAglan/Docflow_Backend) (NestJS).

## Stack

| Domaine | Outils |
| --- | --- |
| Application | React 18, TypeScript, React Router 7 |
| Build | Vite 8 |
| Interface | Tailwind CSS, shadcn/ui (Radix UI), lucide-react, sonner |
| Données | axios (client unique), TanStack Query |
| Aperçus | mammoth (Word), SheetJS (Excel), DOMPurify |
| Qualité | ESLint, Vitest, Testing Library, GitHub Actions, CodeQL |

## Démarrage

Prérequis : Node.js ≥ 20.19 et l'API DocFlow lancée (par défaut sur `http://localhost:3000`).

```bash
git clone https://github.com/elomAglan/docflow-hub.git
cd docflow-hub
npm ci
cp .env.example .env    # puis ajustez VITE_API_URL
npm run dev             # http://localhost:8080
```

## Configuration

| Variable | Description | Défaut |
| --- | --- | --- |
| `VITE_API_URL` | URL de l'API, sans slash final | `http://localhost:3000` en développement ; **obligatoire en production** |

Les variables `VITE_*` sont intégrées au bundle au moment du build : n'y mettez jamais de secret.

## Scripts

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm run build` | Build de production dans `dist/` |
| `npm run preview` | Sert le build localement |
| `npm run typecheck` | Vérification TypeScript |
| `npm run lint` | ESLint |
| `npm test` | Tests unitaires et de composants (Vitest) |
| `npm run check` | Tout ce qui précède, comme la CI |

## Architecture

```
src/
├── config/env.ts          URL de l'API (VITE_API_URL)
├── lib/
│   ├── api.ts             client axios unique : jeton, erreurs lisibles, session expirée (401)
│   ├── session.ts         lecture/écriture de la session (localStorage)
│   ├── roles.ts           normalisation des rôles et groupes d'accès
│   ├── navigation.ts      redirection sûre après connexion
│   └── preview.ts         aperçus de documents sécurisés (HTML nettoyé, types MIME imposés)
├── services/              un module par ressource de l'API
├── components/            mise en page, garde de routes, ErrorBoundary, composants shadcn/ui
├── pages/                 écrans, chargés à la demande (React.lazy)
└── test/                  configuration des tests
```

Principes :

- **Un seul client HTTP** (`lib/api.ts`). Aucun service n'écrit d'URL ni de jeton en dur.
- **Contrôle d'accès** : `ProtectedRoute` masque les écrans selon le rôle. La sécurité réelle reste côté API, qui vérifie chaque requête.
- **Documents non fiables** : le HTML produit à partir des fichiers Word et Excel passe par DOMPurify. Les aperçus intégrés sont limités aux PDF et aux images, avec un type MIME imposé, pour qu'un fichier piégé (HTML, SVG) ne s'exécute jamais dans l'application.
- **Performance** : routes chargées à la demande ; mammoth et SheetJS ne se chargent qu'à l'ouverture d'un aperçu.

## Rôles

| Rôle | Accès |
| --- | --- |
| `SUPER_ADMIN` | Entreprises, plans, abonnements, plus tous les écrans d'administration |
| `ADMIN` | Utilisateurs, départements, rôles, journal d'audit |
| `MANAGER` | Utilisateurs et départements |
| `USER` | Documents, catégories, espace privé (si autorisé), profil |

## Déploiement

L'application est un site statique (`dist/`). Elle se déploie sur n'importe quel hébergeur qui renvoie `index.html` pour les routes inconnues.
Le fichier `vercel.json` configure Vercel : réécriture SPA, cache long des assets et en-têtes de sécurité.
Pensez à définir `VITE_API_URL` dans les variables d'environnement du projet.

## Contribuer

Voir [CONTRIBUTING.md](CONTRIBUTING.md). Pour signaler une faille, voir [SECURITY.md](SECURITY.md).

## Licence

[MIT](LICENSE) © Elom AGLAN
