# JORDY Haircare — boutique en ligne

Dossiers : `frontend/` (React + Vite + Tailwind) et `backend/` (Express + TypeScript + MongoDB).

## État d'avancement

**Phase 1 (frontend), testée** : accueil, boutique, 3 fiches produit, panier, checkout, pages de contenu et légales, mobile.

**Bilingue FR/EN (testé)** : bouton FR/EN dans l'en-tête, choix mémorisé (sinon langue du navigateur, français par défaut), textes du site,
fiches produit, erreurs du serveur (en-tête `X-Lang`). Les liens du site ne changent pas selon la langue (une seule URL par page) :
le référencement Google distinct FR/EN n'est donc pas géré. Le message de commande WhatsApp envoyé à la boutique reste en français.

**Catalogue (votre version)** : Hair Oil 60 ml 2 500 FCFA et 100 ml 4 000 FCFA ; Hair Tea 3 500 FCFA (champ `quantity: 3`, non affiché, à confirmer) ;
Hair Cream 3 000 FCFA. Stocks provisoires : 20 par format.

**Phase 2 (backend)**
- Tests automatiques (`npm test` dans `backend/`) : totaux, validation des commandes et du téléphone, réglages, photos,
  annulation automatique, alerte de commande, protection des routes admin, en-têtes de sécurité.
- Testé de bout en bout contre une vraie base MongoDB locale : commande, réservation et restitution du stock, codes promo
  (limite d'utilisations, expiration), réglages, création/modification/suppression de produit, photos, annulation automatique.
- **Pas encore testé avec MongoDB Atlas** (la base de production) : faites le test de bout en bout ci-dessous avant la mise en ligne.

**Administration (`/admin`)** : tout se règle sans toucher au code.
- Commandes : recherche, filtre, statut de commande et de paiement, impression ; pastille du nombre de commandes en attente.
- Produits : création, modification de tous les textes (FR/EN), formats, prix, stock, prix promo, catégorie, publication,
  mise en avant, photos (réduites dans le navigateur puis stockées dans MongoDB), suppression.
- Réglages : nom, slogan, bandeau, WhatsApp, e-mail, Instagram, Facebook, TikTok ; villes livrées et frais ; retrait (adresse, horaires) ;
  moyens de paiement actifs et numéros Mobile Money ; codes promo ; textes de l'accueil, « Notre histoire », FAQ ; 4 pages légales ;
  e-mail d'alerte de nouvelle commande ; délai d'annulation automatique des commandes en attente (48 h par défaut, stock restitué).
- La session est gardée dans l'onglet (`sessionStorage`) et expire après 8 h.

**Alerte e-mail de nouvelle commande** : renseignez `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` (et `SMTP_FROM`) dans `backend/.env`,
puis l'adresse destinataire dans Réglages > Commandes et alertes. Sans ces réglages, aucune alerte n'est envoyée (la commande est enregistrée).

**Sans serveur (`VITE_API_URL` vide)** : le site fonctionne en mode WhatsApp avec les valeurs de `frontend/src/data/site.ts`
et `frontend/src/data/products.ts` ; l'admin n'est alors pas disponible.

**Pas encore fait** : paiement en ligne automatisé (CinetPay/Flutterwave), comptes clients, avis clients, sauvegardes automatiques de la base.
Le sitemap est généré au build à partir de `frontend/src/data/products.ts` : un produit créé dans l'admin n'y figure pas.

**Provisoire** : stocks (20 par produit), frais de livraison, code `BIENVENUE10`, textes produits et légaux (à remplir dans l'admin).

## Lancer en local
1. Base de données : créez un cluster gratuit sur MongoDB Atlas (ou installez MongoDB), récupérez l'URI de connexion.
2. Backend :
```
cd backend
npm install
copy .env.example .env      (Mac/Linux : cp)
```
Éditez `.env` : `MONGODB_URI`, `MONGODB_DB_NAME` (nom de la base, facultatif : sinon celui de l'URI), `JWT_SECRET` (32+ caractères aléatoires ;
le serveur refuse de démarrer en production avec la valeur d'exemple), `ADMIN_EMAIL`, `ADMIN_PASSWORD` (12+ caractères, trois types parmi
minuscules, majuscules, chiffres, symboles, sans mot courant : le seed refuse un mot de passe faible).
Changer le mot de passe d'un compte admin existant : modifiez `ADMIN_PASSWORD`, puis `npm run seed -- --reset-admin-password`.
Si la connexion à Atlas échoue avec `querySrv ECONNREFUSED`, ajoutez `DNS_SERVERS=1.1.1.1,8.8.8.8`.
```
npm run seed       # produits, zones de livraison, code promo, compte admin
npm run seed -- --reset-products   # seulement si une ancienne version du catalogue est déjà en base
npm run dev        # API sur http://localhost:4000
npm test
```
3. Frontend : dans `frontend/.env.local`, ajoutez `VITE_API_URL=http://localhost:4000`, puis `npm run dev`.

## Test de bout en bout (à faire une fois)
1. Passez une commande sur le site : vous obtenez un numéro `JH-…`.
2. Ouvrez `/admin` et connectez-vous avec ADMIN_EMAIL / ADMIN_PASSWORD, ou par l'API : `POST /api/admin/auth/login` avec `{ "email", "password" }` → `token`.
3. `GET /api/admin/orders` avec l'en-tête `Authorization: Bearer <token>` : la commande apparaît, et le stock du produit a baissé.
4. `PATCH /api/admin/orders/<numéro>` avec `{ "status": "cancelled" }` : le stock est restitué.

## API
Publique : `GET /api/products`, `/api/products/:slug`, `/api/delivery-zones`, `/api/settings`, `/api/discounts/:code`, `/api/images/:id`
· `POST /api/orders` · `GET /api/orders/track?number=&phone=` · `POST /api/contact` · `POST /api/newsletter`.
Admin (jeton requis) : `POST /api/admin/auth/login` · `GET /api/admin/stats|orders|products|messages|subscribers|discounts|delivery-zones|settings`
· `PATCH /api/admin/orders/:numéro` · `POST /api/admin/products` · `PATCH|DELETE /api/admin/products/:id` · `POST /api/admin/products/:id/images`
· `PUT /api/admin/settings|delivery-zones|discounts` · `DELETE /api/admin/delivery-zones/:ville|discounts/:code`.

Règles : les prix sont toujours recalculés côté serveur ; le stock est décrémenté de façon atomique et restitué en cas d'annulation ;
le chiffre d'affaires ne compte que les commandes au paiement `paid` et non annulées (à marquer à la main pour l'instant).

## Déploiement
- Frontend sur Vercel : racine `frontend`, variables `VITE_*` (dont `VITE_API_URL` = URL publique du backend).
- Backend sur un hébergeur Node (Render, Railway…) : build `npm run build`, démarrage `npm start`,
  variables de `.env.example`, avec `CORS_ORIGINS` = URL de votre site Vercel.
- Base : MongoDB Atlas (autorisez l'IP de l'hébergeur).
