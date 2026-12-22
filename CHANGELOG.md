# Changelog

Format : [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/). Versionnage : [SemVer](https://semver.org/lang/fr/).

## [1.0.0] - 2026-12-22

### Sécurité

- Les aperçus Word et Excel sont nettoyés par DOMPurify (corrige une XSS stockée par document piégé).
- Aperçu intégré limité aux PDF et aux images, avec un type MIME imposé : un fichier HTML ou SVG ne s'exécute plus dans l'application.
- La redirection après connexion n'accepte que des chemins internes.
- Les écrans Entreprises, Plans et Abonnements sont réservés au rôle `SUPER_ADMIN`.
- Mises à jour des dépendances vulnérables (`npm audit` : 0 vulnérabilité) ; SheetJS installé depuis son CDN officiel.

### Ajouté

- Client HTTP unique (`src/lib/api.ts`) : URL configurable (`VITE_API_URL`), jeton, messages d'erreur lisibles, gestion de la session expirée.
- Page de détail d'un document branchée sur l'API (elle affichait des données fictives).
- ErrorBoundary et chargement des pages à la demande.
- Tests Vitest et Testing Library, CI GitHub Actions, CodeQL, Dependabot.
- Documentation : README, CONTRIBUTING, SECURITY, code de conduite, modèles d'issue et de PR.

### Modifié

- Passage à Vite 8 et React Router 7 ; `any` remplacés par des types explicites.
- Bundle initial réduit : mammoth et SheetJS ne se chargent qu'à l'ouverture d'un aperçu.

### Supprimé

- Données fictives, composants et dépendances inutilisés, fichiers propres à Lovable.
