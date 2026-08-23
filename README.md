# ShopMaur V3
## Lancer
1. Installer Node.js 18+.
2. Ouvrir un terminal dans ce dossier.
3. `npm install`
4. Copier `.env.example` en `.env`.
5. `npm start`
6. Ouvrir http://localhost:3000

## Comptes
Création de compte client ou vendeur. Les vendeurs peuvent publier des produits.

## Paiement
Le checkout est préparé pour Moosyl, qui documente une intégration Mauritanie avec Bankily, Sedad et Masrvi. Sans clé API, le site reste en mode démo.
Pour le réel, renseigner `MOOSYL_SECRET_KEY` dans `.env`, puis adapter le payload/webhook selon les clés de production fournies par Moosyl.
Ne mets jamais une clé secrète dans le JavaScript du navigateur.
