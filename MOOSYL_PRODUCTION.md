# ShopMaur — Paiement Moosyl réel

Cette version utilise le flux Moosyl Payment Request + Hosted Checkout Session.

## Variables Vercel
- `MOOSYL_SECRET_KEY` : clé secrète LIVE (`sk_live_...`)
- `MOOSYL_WEBHOOK_SECRET` : secret webhook fourni/configuré par Moosyl
- `MOOSYL_PUBLISHABLE_KEY` : clé publique LIVE si nécessaire pour le frontend
- `MOOSYL_API_URL=https://api.moosyl.com`
- `PUBLIC_APP_URL=https://TON-DOMAINE`

La clé secrète reste uniquement côté serveur.

## Flux
1. ShopMaur crée la commande et recalcule le total côté serveur.
2. Le backend crée un `/payment-request` avec `transactionId = order.id`.
3. Le backend crée une `/checkout-session`.
4. Le client est redirigé vers `checkoutUrl`.
5. Moosyl notifie `/api/payments/webhook`.
6. Le webhook est vérifié en HMAC-SHA256.
7. La commande passe à `paid` ou `failed`.

Moosyl documente ce flux et indique que les webhooks sont signés HMAC-SHA256.

## Configuration Moosyl
Dans le dashboard Moosyl, configure le webhook de paiement vers :
`https://TON-DOMAINE/api/payments/webhook`

Utilise le secret webhook correspondant à `MOOSYL_WEBHOOK_SECRET`.

## Passage en production
1. Tester avec les clés `sk_test_` / `pk_test_`.
2. Vérifier une commande de bout en bout.
3. Vérifier que le webhook change bien la commande.
4. Remplacer par les clés `sk_live_` / `pk_live_`.
5. Faire un premier paiement réel de faible montant.
6. Vérifier le règlement dans le dashboard Moosyl.

Ne mets jamais `sk_live_...` dans `public/` ou dans le navigateur.
