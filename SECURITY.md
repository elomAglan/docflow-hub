# Politique de sécurité

## Versions supportées

Seule la branche `main` (dernière version déployée) reçoit des correctifs.

## Signaler une vulnérabilité

Merci de **ne pas** ouvrir d'issue publique.

Écrivez à **[aglanelom00@gmail.com](mailto:aglanelom00@gmail.com)**, ou utilisez **Security → Advisories → Report a vulnerability** sur GitHub.

Indiquez si possible :

- la description et l'impact (données exposées, élévation de privilèges…) ;
- les étapes pour reproduire ;
- une piste de correctif.

Accusé de réception sous 72 heures.

## Mesures en place

- Jeton envoyé uniquement à l'API configurée (`VITE_API_URL`) ; session fermée automatiquement sur une réponse 401.
- Aperçus de documents : HTML nettoyé par DOMPurify ; aperçu intégré limité aux PDF et aux images, avec un type MIME imposé.
- Redirection après connexion limitée aux chemins internes (pas d'open redirect).
- En-têtes de sécurité et dépendances surveillées : Dependabot, CodeQL, `npm audit`.

Les contrôles d'accès de l'interface ne servent qu'au confort d'utilisation : l'autorisation est vérifiée par l'API ([Docflow_Backend](https://github.com/elomAglan/Docflow_Backend)).
