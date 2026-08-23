# ShopMaur V5 — Supabase Auth + Vercel

## 1. Supabase
- Exécute `supabase_v5.sql` après le schéma V4.
- Dans Authentication > Providers, active Email.
- Configure Site URL et Redirect URLs vers ton domaine Vercel.
- Copie l'URL du projet et la publishable/anon key.

Supabase Auth gère la session dans le navigateur; `signUp`, `signInWithPassword` et `getUser` sont utilisés selon la documentation officielle.
## 2. Vercel
Variables:
SUPABASE_URL
SUPABASE_ANON_KEY
SUPABASE_SECRET_KEY
MOOSYL_SECRET_KEY
MOOSYL_PUBLISHABLE_KEY

La clé ANON/PUBLISHABLE peut être utilisée dans le navigateur avec RLS. La SECRET KEY reste uniquement serveur.
## 3. Vendeur
À l'inscription, le rôle `seller` est enregistré via le trigger de profil. Pour une vraie marketplace, ajoute ensuite une validation admin des vendeurs avant d'autoriser la vente.
## 4. Production
Avant de prendre de vrais paiements: tester webhook HTTPS, signature du webhook, calcul du total côté serveur, stock, remboursements et validation des vendeurs.
