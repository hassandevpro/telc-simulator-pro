# Mise en production : variables, réglages et base de données

> Rien dans ce document n'a été exécuté sur la production. Les libellés des
> interfaces externes sont donnés de mémoire et peuvent différer légèrement.
> Compléments : [`SECURITY.md`](./SECURITY.md) (ordre de déploiement, bucket
> audio, retour arrière) et [`STAGING.md`](./STAGING.md) (tests manuels).

## 1. Avant tout déploiement

1. **Sauvegarder la base entière** (au minimum les tables `User` et `Payment`) et
   vérifier que la sauvegarde se restaure.
2. Lancer l'audit en lecture seule **avant** puis **après** les migrations et
   comparer : `psql "<url>" -f scripts/audit-entitlements.sql`.
3. Remplir [`src/config/legal.ts`](../src/config/legal.ts) : aucun
   « à compléter » ne doit rester sur les pages publiques.
4. Choisir un moment sans examen organisé par un centre.

## 2. Variables d'environnement (Vercel, périmètre *Production*)

Une variable n'est lue qu'au **déploiement suivant**. Les `NEXT_PUBLIC_*` sont
figées au **build**. Ne jamais copier les valeurs de production dans *Preview*.

### Obligatoires

| Variable | Rôle |
| --- | --- |
| `DATABASE_URL` | PostgreSQL (Supabase, *Session pooler*, port 5432) |
| `AUTH_SECRET` | Signe les sessions. Le changer déconnecte tout le monde |
| `APP_URL` | Adresse publique, `https://VOTRE-DOMAINE` (liens de mot de passe) |
| `NEXT_PUBLIC_SUPABASE_URL` | Projet Supabase (aussi utilisée par la politique de sécurité) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Clé publique, envoi de fichiers par jeton signé |
| `SUPABASE_SERVICE_ROLE_KEY` | **Secrète**, accès serveur aux audios |
| `CAMERPAY_API_TOKEN` | Jeton du compte CamerPay réel |
| `CAMERPAY_WEBHOOK_SECRET` | Identique à celui du compte CamerPay |
| `CRON_SECRET` | Long et aléatoire ; sans lui la réconciliation planifiée est refusée |
| `RESEND_API_KEY` | Sans elle **aucun e-mail ne part** (mot de passe, vérification, reçu) |
| `ALERT_EMAIL` | Adresse qui reçoit les alertes de paiement ; vide : aucune alerte |
| `EMAIL_FROM` | Expéditeur sur un domaine vérifié dans Resend |

### Recommandées ou selon les fonctions utilisées

| Variable | Rôle |
| --- | --- |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Limitation des tentatives partagée entre instances (noms `KV_REST_API_*` acceptés). Sans elles, ou en cas de panne, la limite est propre à chaque instance |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | Connexion Google |
| `EMAIL_VERIFICATION_REQUIRED` | `true` **seulement après** l'étape 7 |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Carte bancaire |
| `FLW_SECRET_KEY`, `FLW_SECRET_HASH` | Flutterwave |
| `ELEVENLABS_API_KEY`, `ELEVENLABS_MODEL`, `ELEVENLABS_VOICES` | Génération d'audio par l'administration |
| `AUDIO_URL_TTL_SECONDS` | Validité des URL audio (défaut 1200) |
| `CAMERPAY_API_URL` | Seulement pour un autre point d'accès que celui par défaut |

### Interdites en production

| Variable | Pourquoi |
| --- | --- |
| `CAMERPAY_WEBHOOK_TRACE` | Journalisation de mise au point |
| `TEST_DATABASE_URL` | Les tests **vident** la base désignée |
| `NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY` | Exposerait la clé secrète au navigateur |

## 3. Base de données

Le build Vercel **n'applique pas** les migrations. Elles se lancent à la main,
depuis un poste à jour sur la version à déployer.

`prisma.config.ts` lit le fichier `.env` du poste : définir `DATABASE_URL` dans
le terminal et **vérifier l'hôte affiché** avant de valider quoi que ce soit.

```powershell
$env:DATABASE_URL = '<URL session pooler>'     # à ne pas enregistrer dans un fichier
npx prisma migrate status                      # lecture seule : ce qui reste à appliquer
npx prisma migrate deploy                      # applique les migrations manquantes
npx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --exit-code
Remove-Item Env:DATABASE_URL
```

Attendu à la dernière commande : « No difference detected » (code 0). Toute
différence, ou un `migrate status` qui signale un historique incohérent :
**s'arrêter** et analyser. Vérifié le 28/11/2026 sur une base locale vide : les
9 migrations produisent exactement `schema.prisma`. L'état de la base de
production reste à vérifier avec les commandes ci-dessus.

**Jamais en production** : `prisma migrate dev`, `prisma migrate reset`,
`prisma db push`, `prisma db seed`. Le seed refuse désormais toute base non
locale.

### Comptes de démonstration

Des comptes en `@telc-simulator.local` créés par le seed ont un mot de passe
**écrit dans le dépôt**. Avant l'ouverture au public, vérifier qu'aucun n'est
utilisable, en particulier un compte `SUPER_ADMIN` :

```sql
select email, role, "createdAt" from "User" where email like '%@telc-simulator.local';
```

## 4. Vercel

- *Settings → Environment Variables* : vérifier que *Preview* ne contient ni la
  base ni les clés de production.
- Domaine : définir le domaine public définitif, et le reporter dans `APP_URL`.
  Les adresses de rappel de paiement reprennent le domaine **utilisé par le
  visiteur** : rediriger les autres domaines vers le principal.
- Tâches planifiées (`vercel.json`), une fois par jour : réconciliation des
  paiements (05:00 UTC) et relances de renouvellement (07:00 UTC). Une fréquence plus élevée dépend de l'offre Vercel.

## 5. Supabase

- Bucket `audio` **privé**, à faire **après** le déploiement : `SECURITY.md` §2.
- Puis `npm run check:audio` : tous les contrôles doivent réussir.
- Sauvegardes : vérifier ce que l'offre souscrite conserve réellement.

## 6. CamerPay

- Compte **réel** (et non sandbox), même secret de webhook des deux côtés.
- Adresse de rappel : `https://VOTRE-DOMAINE/api/payments/camerpay/webhook`.
- Faire un **paiement réel** de bout en bout avec Orange Money, puis vérifier le
  plan, les crédits, « Mes paiements » et le reçu.
- Après ce paiement réussi seulement : confirmer le nom de l'en-tête de signature
  et retirer le bloc de journalisation temporaire du webhook.
- MTN MoMo reste désactivé (`src/config/payments.ts`).

## 7. Resend (e-mails)

1. Vérifier le domaine d'envoi (enregistrements DNS) et définir `EMAIL_FROM`.
2. Tester **avec une vraie boîte** : inscription (lien de vérification), « mot de
   passe oublié », reçu après paiement. Regarder aussi les indésirables.
3. Seulement ensuite : `EMAIL_VERIFICATION_REQUIRED=true`. Les comptes dont
   l'adresse n'est pas vérifiée ne pourront alors plus se connecter avant de
   l'avoir confirmée : les compter d'abord
   (`select count(*) from "User" where "emailVerified" is null;`).

## 8. Google OAuth

- URI de redirection autorisée : `https://VOTRE-DOMAINE/api/auth/callback/google`.
- Écran de consentement publié, avec les liens `/confidentialite` et `/cgv`.

## Surveillance : `/api/health`

Branchez un outil de surveillance externe sur `https://VOTRE-DOMAINE/api/health` :
**200** = base joignable et réglages obligatoires présents ; **503** = à examiner.
La réponse publique ne nomme aucun réglage. Pour savoir lesquels manquent
(noms seulement, jamais les valeurs) :

```
curl -H "Authorization: Bearer $CRON_SECRET" https://VOTRE-DOMAINE/api/health
```

Cette adresse vérifie la **présence** des réglages, pas leur validité : elle ne
prouve ni qu'un paiement ni qu'un e-mail aboutit.

## 9. En-têtes de sécurité : à contrôler après déploiement

Définis dans [`src/config/security-headers.ts`](../src/config/security-headers.ts).
La politique a été testée en local, **pas avec les vrais services**. Sur le
domaine déployé, console du navigateur ouverte (aucun message *Content Security
Policy* attendu) :

- [ ] écoute d'un audio Hören stocké sur Supabase ;
- [ ] envoi puis aperçu d'un audio dans l'administration ;
- [ ] connexion avec Google ;
- [ ] ouverture d'une page de paiement ;
- [ ] `curl -sI https://VOTRE-DOMAINE` montre `content-security-policy`,
      `x-content-type-options`, `referrer-policy`, `permissions-policy`.

Un nouvel outil chargé par le navigateur (mesure d'audience, suivi d'erreurs)
doit être ajouté à la politique. Sur les déploiements *Preview*, la barre d'outils
Vercel peut être bloquée.
