# Provider setup notes

## 1. ASBDATA (data / airtime / bills) — https://asbdata.com

- Auth: `Authorization: Token <ASBDATA_TOKEN>`
- Base URL: `https://asbdata.com`
- Endpoints used:
  - `GET /api/network/` — data plan catalog
  - `POST /api/data/` — buy data
  - `POST /api/topup/` — buy airtime (`airtime_type`: VTU / awuf4U / Share and Sell)
  - `POST /api/billpayment/` — electricity
  - `POST /api/cablesub/` — cable TV
- Docs: https://documenter.getpostman.com/view/12429346/UVe9QUS8
- Env: `ASBDATA_TOKEN`, optional `ASBDATA_PLATFORM_MARKUP_NGN`, `ASBDATA_AIRTIME_TYPE`

Without a token the app uses **simulated** purchases and a small fallback plan list.

## 2. BillStack (wallet funding) — https://billstack.co/

The Wallet page provisions a permanent BillStack virtual account, then credits transfers only after validating the BillStack webhook and confirming the transaction through BillStack's transaction lookup API.

1. User adds a valid Nigerian phone number and BVN or NIN on Profile.
2. `POST /api/wallet/funding/account` creates the BillStack account.
3. User transfers to the displayed account from any bank app.
4. BillStack sends `PAYMENT_NOTIFICATION` to `POST /api/webhooks/billstack`.
5. The app checks `x-wiaxy-timestamp` and `x-wiaxy-signature-256`, verifies the transaction, then credits the wallet once.

Set these environment variables in Vercel:

```env
BILLSTACK_SECRET_KEY=your-secret-key
# Optional: 9PSB, SAFEHAVEN, PROVIDUS, or PALMPAY (default PALMPAY)
BILLSTACK_VIRTUAL_ACCOUNT_BANK=PALMPAY
```

Register this production webhook URL with BillStack:

```text
https://YOUR-HOST/api/webhooks/billstack
```

BillStack account creation requires the user's BVN or NIN and a valid Nigerian phone number. Configure the webhook with BillStack's signed notification headers. Legacy PalmPay and Flutterwave webhook routes remain available to settle transfers sent to previously issued accounts; the app no longer offers those providers for new accounts.

## 4. Termii (OTP/SMS) — https://termii.com

- Register sender ID; request **DND/transactional** route so MTN delivers overnight  
- Env: `TERMII_API_KEY`, `TERMII_SENDER_ID`  
- Without a key, OTPs are logged to the server console (dev only)

## 5. GoldAPI — https://www.goldapi.io

Optional. Without a key the Watch page shows a mock gold price. `USD_NGN_FALLBACK_RATE` converts USD→NGN until a live FX source is added.

## 6. NGX stocks

Still mock on the Watch page. Official NGX data is expensive at MVP stage.

## Regulatory note

Holding customer wallet balances in Nigeria is regulated. Partner with a licensed entity (MFB/PSB) or obtain the right license before treating balances as real production e-money.
