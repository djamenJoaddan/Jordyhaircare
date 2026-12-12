# JORDY Haircare — Boutique en ligne

Boutique en ligne bilingue (FR/EN) et interface d'administration pour la marque de soins capillaires naturels **JORDY Haircare**, structurée en deux dossiers : `frontend/` (**React + Vite + Tailwind CSS**) et `backend/` (**Express + TypeScript + MongoDB**).

## Table des matières
- [État d'avancement](#état-davancement)
- [Administration (`/admin`)](#administration-admin)
- [Fonctionnement sans serveur](#fonctionnement-sans-serveur)
- [Limites connues & éléments provisoires](#limites-connues--éléments-provisoires)
- [Lancer le projet en local](#lancer-le-projet-en-local)
- [Test de bout en bout](#test-de-bout-en-bout)
- [API](#api)
- [Règles métier](#règles-métier)
- [Déploiement](#déploiement)

---

## État d'avancement

### Phase 1 — Frontend (testé)
- **Pages & parcours :** accueil, boutique, 3 fiches produit, panier, checkout, pages de contenu et pages légales, adaptation mobile.
- **Bilingue FR/EN :** bouton de bascule dans l'en-tête, choix mémorisé (sinon détection de la langue du navigateur, avec le français par défaut), traduction des textes du site, fiches produit et messages d'erreur serveur via l'en-tête `X-Lang`.
  - *Limite SEO :* les URLs ne changent pas selon la langue (une seule URL par page), le référencement Google distinct FR/EN n'est donc pas géré.
  - *WhatsApp :* le message de commande envoyé à la boutique reste en français.
- **Catalogue (version actuelle) :**
  - **Hair Oil :** 60 ml à **2 500 FCFA** et 100 ml à **4 000 FCFA**
  - **Hair Tea :** **3 500 FCFA** *(champ `quantity: 3`, non affiché, à confirmer)*
  - **Hair Cream :** **3 000 FCFA**
  - **Stocks provisoires :** 20 unités par format.

### Phase 2 — Backend & Administration
- **Tests automatisés (`npm test` dans `backend/`) :** calcul des totaux, validation des commandes et des numéros de téléphone, réglages, images, annulation automatique, alerte de commande, protection des routes admin, en-têtes de sécurité.
- **Tests d'intégration (MongoDB local) :** passage de commande, réservation et restitution du stock, codes promo (limite d'utilisations, expiration), réglages, CRUD produits, gestion des photos, annulation automatique.
- **MongoDB Atlas (production) :** non encore testé de bout en bout — exécuter le scénario de test avant la mise en ligne.

---

## Administration (`/admin`)

La gestion quotidienne se fait directement depuis l'interface `/admin` sans modifier le code :

- **Commandes :** recherche, filtrage, mise à jour des statuts de commande et de paiement, impression, badge indiquant le nombre de commandes en attente.
- **Produits :** création, édition de tous les textes (FR/EN), formats, prix, stock, prix promo, catégorie, statut publié/mis en avant, suppression, et upload de photos (compressées côté navigateur puis stockées dans MongoDB).
- **Réglages généraux :** nom, slogan, bandeau, WhatsApp, e-mail, liens sociaux (Instagram, Facebook, TikTok), villes de livraison et tarifs, retrait sur place (adresse, horaires), moyens de paiement actifs et numéros Mobile Money, codes promo, textes d'accueil / *Notre histoire* / FAQ, 4 pages légales, e-mail d'alerte nouvelle commande, et délai d'annulation automatique des commandes en attente (48 h par défaut, avec restitution du stock).
- **Session & alertes e-mail :**
  - Session conservée dans `sessionStorage` (par onglet) avec expiration après **8 h**.
  - **Alertes e-mail :** configurer `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` (et `SMTP_FROM`) dans `backend/.env`, puis renseigner l'adresse destinataire dans **Réglages > Commandes et alertes**. Sans cette configuration, la commande est enregistrée mais aucun e-mail n'est envoyé.

---

## Fonctionnement sans serveur

Si `VITE_API_URL` est laissé vide, le frontend fonctionne en **mode WhatsApp** à partir des données statiques (`frontend/src/data/site.ts` et `frontend/src/data/products.ts`). L'espace `/admin` n'est pas disponible dans ce mode.

---

## Limites connues & éléments provisoires

- **Non encore implémenté :** paiement en ligne automatisé (CinetPay / Flutterwave), comptes clients, avis clients, sauvegardes automatisées de la base de données.
- **Sitemap :** généré au build à partir de `frontend/src/data/products.ts` — les produits ajoutés uniquement via `/admin` n'y apparaissent pas automatiquement.
- **Données provisoires :** stocks (20 par produit), frais de livraison, code promo `BIENVENUE10`, ainsi que certains textes produits et pages légales à compléter dans l'admin.

---

## Lancer le projet en local

### 1. Base de données
Créez un cluster gratuit sur **MongoDB Atlas** (ou installez MongoDB en local) et récupérez votre URI de connexion.

### 2. Backend
```bash
cd backend
### screenshot
<img width="1913" height="975" alt="Home pmg" src="https://github.com/user-attachments/assets/dab387fa-df83-44cb-8d50-7aa5e6e533e0" />
<img width="1920" height="1029" alt="checkout" src="https://github.com/user-attachments/assets/361e1653-c68f-4adc-b867-d42fc685e30f" />
<img width="1917" height="1018" alt="orderpage" src="https://github.com/user-attachments/assets/e4e0d878-3826-42e4-8b2c-3d02008f64e7" />
<img width="1920" height="1031" alt="Adminpage" src="https://github.com/user-attachments/assets/f6032c12-3a60-4297-89fb-7c7b51657674" />
<img width="1911" height="984" alt="shop" src="https://github.com/user-attachments/assets/f366dd62-243a-4ed9-9b1f-6af64f12ad41" />







npm install
cp .env.example .env   # Windows : copy .env.example .env
