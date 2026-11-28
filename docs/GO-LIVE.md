# Liste de mise en ligne

À cocher dans l'ordre. Détails : `MISE-EN-PRODUCTION.md`, `EXPLOITATION.md`,
`SECURITY.md`.

## A. Code

- [ ] Décider du travail non enregistré dans le dossier principal (vérification
      d'e-mail), le fusionner et résoudre les conflits attendus
- [ ] Après fusion : `npm test` avec base de test locale, `npm run lint`,
      `npm run build`
- [ ] Revoir le travail sur le calendrier : ses migrations ne doivent pas être
      appliquées à la base actuelle sans revue

## B. Comptes et sécurité

- [ ] Neutraliser les comptes `@telc-simulator.local` de la base distante (mot de
      passe écrit dans le dépôt, dont un super-administrateur)
- [ ] Vérifier la liste des super-administrateurs
- [ ] Variables Vercel *Production* complètes, dont `APP_URL` (avant le build)
- [ ] *Preview* sans la base ni les clés de production
- [ ] `NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY` absente

## C. Offres payantes

- [ ] Vercel Pro (le site vend) et clause d'usage commercial relue
- [ ] Offre Supabase choisie ; sauvegarde en place **et restauration testée**
- [ ] Prix et quotas de `EXPLOITATION.md` §10 revérifiés

## D. Base de données et audio

- [ ] Sauvegarde juste avant les migrations (`User` et `Payment` compris)
- [ ] `prisma migrate status`, puis `deploy`, puis `diff` sans différence
- [ ] Bucket `audio` privé, `npm run check:audio` réussi
- [ ] MP3 de la démo envoyé ; décider du sort des examens publiés sans audio

## E. Juridique

- [ ] `src/config/legal.ts` rempli (plus aucun repère « à compléter » à l'écran)
- [ ] Textes relus par un juriste
- [ ] Avantages annoncés pour Premium conformes à ce qui existe réellement

## F. Après déploiement

- [ ] `/api/health` répond 200 ; surveillance externe branchée
- [ ] Aucune erreur de politique de sécurité dans la console (accueil, paiement,
      examen avec audio)
- [ ] Resend : domaine vérifié ; e-mails d'inscription et de mot de passe reçus
      sur une vraie boîte ; ensuite seulement `EMAIL_VERIFICATION_REQUIRED`
- [ ] **Paiement Orange Money réel** : plan, crédits, « Mes paiements », reçu
- [ ] Après ce paiement : confirmer l'en-tête de signature, retirer la
      journalisation temporaire du webhook et `CAMERPAY_WEBHOOK_TRACE`
- [ ] Vérifier chez CamerPay le paiement `cmp_f6a6100b…` (double débit possible)
- [ ] Les deux tâches planifiées apparaissent dans Vercel et répondent
- [ ] Examen complet sur un vrai téléphone, avec une connexion mobile
- [ ] Lighthouse mobile sur le vrai domaine : accueil et tarifs à 80 ou plus
- [ ] `ALERT_EMAIL` renseignée ; vérifier la réception d'une alerte (par exemple
      un appel du webhook sans signature valide)
- [ ] *Administration → Utilisateurs* : corriger les accès payants « sans
      échéance » accordés par erreur
