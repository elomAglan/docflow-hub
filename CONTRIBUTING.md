# Contribuer à DocFlow Hub

Merci de votre intérêt ! Toute contribution est bienvenue : correction de bug, amélioration de l'interface, tests, documentation.

## Démarrer

1. Forkez le dépôt, puis clonez votre fork.
2. `npm ci`, puis `cp .env.example .env`.
3. Lancez l'API ([Docflow_Backend](https://github.com/elomAglan/Docflow_Backend)), puis `npm run dev`.

## Workflow

1. Créez une branche depuis `main` : `feat/nom-court`, `fix/nom-court`, `docs/…`.
2. Faites des commits petits et clairs, au format [Conventional Commits](https://www.conventionalcommits.org/fr/) : `feat: ajoute le filtre par tag`, `fix(login): …`.
3. Lancez `npm run check` (typecheck, lint, tests, build) avant de pousser.
4. Ouvrez une Pull Request vers `main` et remplissez le modèle.

## Conventions de code

- TypeScript sans `any` : typez les réponses de l'API dans `src/services`.
- Les appels HTTP passent par `api` (`src/lib/api.ts`). Pour les erreurs, utilisez `getErrorMessage(err)`.
- Le HTML issu d'un document doit passer par `documentToSafeHtml` / `sanitizeHtml` avant tout `dangerouslySetInnerHTML`.
- Pas de `console.log` laissé dans le code.
- Les composants de `src/components/ui` viennent de shadcn/ui : modifiez-les avec parcimonie.
- Ajoutez un test pour toute nouvelle logique (`src/**/__tests__/*.test.ts(x)`).

## Signaler un bug ou proposer une idée

Utilisez les modèles d'issue. Pour une faille de sécurité, **n'ouvrez pas d'issue publique** : voir [SECURITY.md](SECURITY.md).

En contribuant, vous acceptez le [Code de conduite](CODE_OF_CONDUCT.md) et la diffusion de votre contribution sous [licence MIT](LICENSE).
