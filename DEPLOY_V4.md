# ShopMaur V4 — Vercel + Supabase

1. Crée un projet Supabase.
2. Ouvre SQL Editor et exécute `supabase_schema.sql`.
3. Dans Supabase, récupère l'URL et la Secret Key serveur.
4. Crée un dépôt GitHub avec ce dossier.
5. Importe le dépôt dans Vercel.
6. Ajoute `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `MOOSYL_SECRET_KEY` et `MOOSYL_PUBLISHABLE_KEY` dans Vercel.
7. Déploie.
8. Configure l'URL publique dans les réglages Auth de Supabase et ajoute les URLs de preview Vercel si nécessaire.
9. Configure le webhook de paiement sur `/api/payments/webhook` avec HTTPS et vérification de signature avant production.

Sécurité : la Secret Key Supabase et la clé Moosyl privée doivent rester uniquement dans les variables serveur Vercel. Ne les mets jamais dans `public/`.

Note : cette V4 migre la persistance vers Supabase. L'interface premium précédente reste dans `public/index.html`; l'authentification du navigateur doit être migrée vers Supabase Auth pour utiliser pleinement la V4.
