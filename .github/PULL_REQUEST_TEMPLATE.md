## Description

Que change cette Pull Request, et pourquoi ?

## Type de changement

- [ ] Correction de bug (`fix`)
- [ ] Nouvelle fonctionnalité (`feat`)
- [ ] Refactorisation (`refactor`)
- [ ] Documentation (`docs`)
- [ ] Tests (`test`)
- [ ] CI / build (`ci`, `chore`)

## Vérifications

- [ ] `npm run check` passe (typecheck, lint, tests, build)
- [ ] Des tests couvrent la nouvelle logique (`src/**/__tests__`)
- [ ] Les appels HTTP passent par `src/lib/api.ts` (pas d'URL ni de jeton en dur)
- [ ] Tout HTML provenant d'un document est nettoyé (`sanitizeHtml` / `documentToSafeHtml`)
- [ ] Captures d'écran jointes pour un changement visuel

## Contexte supplémentaire

Liens, issue liée (`Closes #…`), impact côté API.
