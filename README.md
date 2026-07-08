# SubscriptionCommerce

Modern, sector-independent subscription commerce MVP. The system supports product catalogs, categories, subscription plans, customer subscriptions, mock payments, generated orders, shipment updates, discount codes, JWT auth, refresh tokens, role-based authorization, PostgreSQL, EF Core migrations, Hangfire renewal jobs, Swagger, React, TypeScript, Vite, and Tailwind CSS.

## Structure

```text
src/backend/SubscriptionCommerce.Domain
src/backend/SubscriptionCommerce.Application
src/backend/SubscriptionCommerce.Infrastructure
src/backend/SubscriptionCommerce.Api
src/frontend/web
```

## Backend

Run PostgreSQL:

```bash
docker compose up -d
```

Apply migrations:

```bash
dotnet ef database update \
  --project src/backend/SubscriptionCommerce.Infrastructure/SubscriptionCommerce.Infrastructure.csproj \
  --startup-project src/backend/SubscriptionCommerce.Api/SubscriptionCommerce.Api.csproj
```

Start API:

```bash
dotnet run --project src/backend/SubscriptionCommerce.Api/SubscriptionCommerce.Api.csproj
```

Swagger is available at the API `/swagger` path in Development. Hangfire dashboard is available at `/jobs`.

Important config lives in `src/backend/SubscriptionCommerce.Api/appsettings.json`. Use `appsettings.Example.json` as a template for real environments. Replace `Jwt:Secret` before any non-local use.

## Frontend

```bash
cd src/frontend/web
cp .env.example .env
npm install
npm run dev
```

The frontend defaults to `http://localhost:5173` and expects the API at `VITE_API_BASE_URL`.

## Useful Commands

```bash
dotnet build SubscriptionCommerce.slnx
npm run build --prefix src/frontend/web
```

## Seed Data

The initial migration includes:

- Roles: `Admin`, `Customer`
- Generic categories
- Generic products
- Core subscription plans
- `WELCOME10` discount code

Create an admin user through the database or add a small seeding routine before production use.

## Payment Design

Payments are provider-based through `IPaymentProvider`. `MockPaymentProvider` is active by default. `IyzicoPaymentProvider` is scaffolded and reads credentials from configuration, so a real integration can be added without changing controllers or subscription flow.

### iyzico Integration

The payment layer is selected with `PaymentSettings:Provider`.

Mock mode:

```json
"PaymentSettings": {
  "Provider": "Mock"
}
```

iyzico sandbox mode:

```json
"PaymentSettings": {
  "Provider": "Iyzico",
  "IyzicoApiKey": "",
  "IyzicoSecretKey": "",
  "IyzicoBaseUrl": "https://sandbox-api.iyzipay.com",
  "CallbackUrl": "https://YOUR_PUBLIC_TUNNEL_URL/api/payments/iyzico/callback",
  "FrontendUrl": "http://localhost:5173",
  "WebhookSecret": "",
  "Currency": "TRY",
  "Locale": "tr",
  "MaxRetryCount": 3,
  "AllowSavedCards": true
}
```

Environment variable equivalents:

```bash
PAYMENT_PROVIDER=Iyzico
IYZICO_API_KEY=...
IYZICO_SECRET_KEY=...
IYZICO_BASE_URL=https://sandbox-api.iyzipay.com
IYZICO_CALLBACK_URL=https://YOUR_PUBLIC_TUNNEL_URL/api/payments/iyzico/callback
FRONTEND_URL=http://localhost:5173

# .NET configuration-style keys are also supported:
PaymentSettings__Provider=Iyzico
PaymentSettings__IyzicoApiKey=...
PaymentSettings__IyzicoSecretKey=...
PaymentSettings__IyzicoBaseUrl=https://sandbox-api.iyzipay.com
PaymentSettings__CallbackUrl=https://YOUR_PUBLIC_TUNNEL_URL/api/payments/iyzico/callback
PaymentSettings__FrontendUrl=http://localhost:5173
PaymentSettings__WebhookSecret=...
PaymentSettings__Currency=TRY
PaymentSettings__Locale=tr
```

Callback and webhook endpoints:

```text
GET|POST /api/payments/iyzico/callback
POST /api/payments/iyzico/webhook
```

Local development needs a public backend callback URL. Prefer Cloudflare Tunnel:

```bash
cloudflared tunnel --url http://localhost:5103
```

Then set:

```bash
IYZICO_CALLBACK_URL=https://<cloudflare-domain>.trycloudflare.com/api/payments/iyzico/callback
FRONTEND_URL=http://localhost:5173
```

If Cloudflare Tunnel is unavailable, ngrok can be used after configuring an ngrok auth token:

```bash
ngrok http 5103
```

Then set:

```bash
IYZICO_CALLBACK_URL=https://<ngrok-domain>.ngrok-free.app/api/payments/iyzico/callback
FRONTEND_URL=http://localhost:5173
```

Test flow:

1. Run PostgreSQL and apply migrations.
2. Start the API with `PaymentSettings:Provider=Iyzico` and sandbox credentials.
3. Start a subscription checkout from the frontend.
4. The API creates a `Pending` payment and returns iyzico checkout form data or `paymentPageUrl`.
5. iyzico sends the `token` to the callback URL.
6. The backend retrieves the checkout result with the token.
7. On success, the backend redirects to `${FRONTEND_URL}/odeme/basarili`.
8. On failure, the backend redirects to `${FRONTEND_URL}/odeme/basarisiz`.

Sensitive card data is never stored. Only provider-issued saved-card tokens such as `ProviderCardToken` and `ProviderCardUserKey` may be stored when saved cards are enabled.

The implementation follows iyzico Checkout Form docs: initialize returns checkout content, payment page URL, and token; callback posts token; retrieve confirms the payment result.
