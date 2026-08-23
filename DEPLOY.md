# Déploiement ShopMaur V3 Premium

## Option recommandée : Vercel
Le projet contient déjà `vercel.json`.

1. Crée un dépôt GitHub et pousse ce dossier.
2. Importe le dépôt dans Vercel.
3. Ajoute les variables d'environnement :
   - `JWT_SECRET`
   - `MOOSYL_SECRET_KEY`
   - `MOOSYL_PUBLISHABLE_KEY` si fournie par ton prestataire
4. Déploie.

## Important avant une vraie mise en production
La V3 actuelle utilise `data.json`, pratique pour une démo/local mais pas adaptée comme base de données de production sur une plateforme serverless. Remplace-la par PostgreSQL/Supabase/Neon avant de recevoir de vraies commandes.
Le webhook de paiement doit aussi être configuré avec l'URL HTTPS publique exacte et vérifié avec la documentation/les identifiants de production du prestataire.

## Test local
npm install
npm start
Puis ouvre http://localhost:3000

## Domaine
Après le premier déploiement, ajoute ton domaine dans les réglages du projet Vercel et configure les DNS indiqués par Vercel.
