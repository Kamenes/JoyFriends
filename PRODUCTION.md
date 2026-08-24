# Joy Friends production handoff

This repository is a production-oriented mobile client prototype for the North American market. It preserves the five product areas in the approved scope: Home, Birds, AI Friends, Shop, and Profile. English (`en-US`), USD, U.S. addresses, Apple Pay, cards, PayPal, UPS-style tracking, X, Facebook, and the system share sheet are the intended market conventions.

## Run and verify

```bash
cd JoyFriends
npm run check
npm run dev
```

The local server applies the same baseline security headers expected at the edge. The default URL is `http://127.0.0.1:4888`; set `JOY_FRIENDS_PORT` before `npm run dev` when another local service owns that port.

For stakeholder review, `index.html` can also be opened directly from Finder/Chrome with a `file://` URL. `app.bundle.js` is the generated classic-script build for that path; run `npm run build:offline` after changing application modules. `npm run check` rebuilds it automatically. AI Friends requires `npm run dev` because its provider credential is intentionally available only to the server; it will not call the model from a `file://` page. Formal deployments should use the local/edge server so security headers, API cookies, media streaming, AI proxying, and payment integrations operate in a real HTTPS origin.

## AI Friends model connection

Copy `.env.example` to the ignored `.env.local` file and set the three `XFYUN_MAAS_*` values. The local server exposes only `/api/ai-friends/chat`; it constructs the system prompt in `ai-friends-prompt.mjs`, adds the selected friend’s server-controlled profile plus safe user-edited name/note/story fields, limits recent history to 20 messages, and forwards the request to the provider. Never put the provider API key in `runtime-config.js`, `app.js`, or a shipped mobile bundle.

Each Bird Friend owns a separate conversation history. Switching friends aborts an in-flight reply before changing the active profile, preventing a response generated for one character from appearing in another character’s chat. Production should additionally add authenticated user authorization, per-user/provider rate limits, redacted request IDs and metrics, abuse controls, conversation export/deletion, and a secrets manager instead of a local environment file.

## Runtime modes

`runtime-config.js` is public deployment configuration; it must never contain secrets.

- Local mode uses deterministic adapters to keep every interaction testable without a backend.
- `api`: the client calls the versioned API described in `api-contract.yaml`. Set `apiBaseUrl` to the HTTPS API origin.

The API uses secure, `HttpOnly`, `SameSite` session cookies. Mutating endpoints must enforce CSRF/origin checks. The client sends an idempotency key for checkout and never retries mutations automatically.

## Data and privacy boundary

- Long-lived local state is schema-validated and allowlisted.
- Shipping name, phone, and address live only in memory for the active checkout. They are not written to `localStorage`.
- The client never accepts, logs, stores, or sends raw card numbers/CVV. Card entry must be hosted or tokenized by the selected PCI-compliant payment provider.
- Camera session URLs must be short-lived and scoped to one device. Stored recordings and AI analysis require retention controls in the backend.
- AI Friends should receive only the minimum recent conversation context. Production services must provide deletion/export controls and enforce per-user authorization.

## Required production integrations

1. Bird camera/device backend: device authentication, HLS or native WebRTC live sessions, capture settings, health, and signed media URLs.
2. Bird/AI backend: recognition evidence, frequent-visitor confirmation, profiles, species guide, visits, highlights, stories, and rate-limited AI Friends chat.
3. Commerce backend: server-authoritative catalog/SKU pricing, variant inventory, tax, shipping quotes, checkout idempotency, verified-purchase reviews, orders, and UPS/carrier webhooks. Product-card and detail-page ratings, stock, delivery dates, and policies in local mode are fixtures and must be replaced by signed-in market data in API mode.
4. Payments: Apple Pay merchant ID and domain association, PayPal app, and a PCI provider for cards. The `/checkout` endpoint returns either a confirmed order or an HTTPS provider redirect/session.
5. Notifications: APNs credentials, user-scoped notification preferences, arrival/AI/official/order categories, and deep links.
6. Membership: StoreKit for digital services/entitlements in the iOS app. Physical goods may use the commerce payment flow; App Store rules must be reviewed for digital accessories and AI service plans.

The web interaction prototype deliberately keeps AI Friend digital accessories out of the physical-goods cart. Its “Get” action marks the StoreKit handoff point; the native iOS implementation must present Apple’s purchase confirmation and update the signed-in entitlement only after a verified transaction.

## iOS/App Store release boundary

The current artifact is an installable-quality interaction and service contract, not a signed native App Store binary. A release still requires a SwiftUI/native shell or native implementation, Apple Developer signing, bundle IDs, entitlements, StoreKit, Apple Pay merchant configuration, APNs, privacy manifests, camera/background policies, accessibility testing on physical devices, and App Review metadata.

Do not ship a generic web-view wrapper as the final top-ranked App Store product. Reuse the information architecture, motion rules, copy, service contracts, and verified states here in the native client.

## Release gates

- Run `npm run check` in CI and block merges on failure.
- Test 375×812, 390×844, and landscape; light/dark; Dynamic Type; VoiceOver; Reduced Motion; Reduced Transparency; and offline/slow/error conditions.
- Verify every API object against a server schema and reject unknown/oversized payloads.
- Configure edge CSP/HSTS, rate limits, bot protection, request IDs, structured redacted logs, and alerting.
- Complete threat modeling, dependency/SBOM review, privacy policy, Terms, CCPA data-request flow, child-safety review, and an external accessibility/security assessment.
- Run sandbox and live-mode payment tests, including duplicate taps, timeout-after-charge, refunds, failed redirects, out-of-stock, tax changes, and address validation.
