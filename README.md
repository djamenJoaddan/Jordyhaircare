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
- Testé automatiquement (15 tests) : calcul des totaux, validation des commandes, protection des routes admin, en-têtes de sécurité.
- Testé avec une API simulée : le checkout envoie la commande, affiche le numéro, gère l'erreur de stock, vide le panier.
- **NON testé contre une vraie base MongoDB** (indisponible dans mon environnement) : création de commande, réservation de stock,
  connexion admin, seed. Faites le test de bout en bout ci-dessous avant toute mise en ligne.

**Tableau de bord admin (testé avec une API simulée, pas avec une vraie base)** : adresse `/admin`. Connexion, statistiques, commandes
(recherche, filtre, changement de statut de commande et de paiement, impression de la facture), prix et stock par format, prix promo,
publication, mise en avant, frais de livraison, codes promo, messages et abonnés. La session est gardée dans l'onglet du navigateur
(`sessionStorage`) et expire après 8 h. Les textes et photos des produits ne se modifient pas encore depuis l'admin.

**Pas encore fait** : paiement en ligne automatisé (CinetPay/Flutterwave),
comptes clients, envoi d'e-mails, avis clients, sitemap, images sur Cloudinary, catalogue du site lu depuis l'API
(le site affiche encore `frontend/src/data/products.ts` ; le serveur, lui, recalcule toujours les prix depuis la base).

**Provisoire** : stocks (20 par produit), frais de livraison, code `BIENVENUE10`, textes produits et légaux.
Gardez `frontend/src/data/products.ts` et `backend/src/seed.ts` identiques tant que le catalogue n'est pas lu depuis l'API.

## Lancer en local
1. Base de données : créez un cluster gratuit sur MongoDB Atlas (ou installez MongoDB), récupérez l'URI de connexion.
2. Backend :
```
cd backend
npm install
copy .env.example .env      (Mac/Linux : cp)
```
Éditez `.env` : `MONGODB_URI`, `JWT_SECRET` (32+ caractères aléatoires), `ADMIN_EMAIL`, `ADMIN_PASSWORD` (10+ caractères).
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
Publique : `GET /api/products`, `/api/products/:slug`, `/api/delivery-zones` · `POST /api/orders` · `GET /api/orders/track?number=&phone=`
· `POST /api/contact` · `POST /api/newsletter`.
Admin (jeton requis) : `POST /api/admin/auth/login` · `GET /api/admin/stats|orders|products|messages|subscribers|discounts|delivery-zones`
· `PATCH /api/admin/orders/:numéro` · `PATCH /api/admin/products/:id` · `PUT /api/admin/delivery-zones|discounts`.

Règles : les prix sont toujours recalculés côté serveur ; le stock est décrémenté de façon atomique et restitué en cas d'annulation ;
le chiffre d'affaires ne compte que les commandes au paiement `paid` et non annulées (à marquer à la main pour l'instant).

## Déploiement
- Frontend sur Vercel : racine `frontend`, variables `VITE_*` (dont `VITE_API_URL` = URL publique du backend).
- Backend sur un hébergeur Node (Render, Railway…) : build `npm run build`, démarrage `npm start`,
  variables de `.env.example`, avec `CORS_ORIGINS` = URL de votre site Vercel.
- Base : MongoDB Atlas (autorisez l'IP de l'hébergeur).
