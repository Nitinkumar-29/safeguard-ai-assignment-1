# Small wallet API

A small Express API for creating accounts, depositing paise, transferring money, and reading balances. Accounts start at zero. Amounts are positive integer paise, so the service never uses floating point currency values.

## Run

Requires Node.js 18 or newer. Run `npm install`, then `npm start`. The API listens on `http://localhost:3000` (override with `PORT`). Run the tests with `npm test`.

## Endpoints

- `POST /accounts` — create an account; returns `{ "id": "…", "balancePaise": 0 }`.
- `GET /accounts/:accountId` — read the account and its balance.
- `POST /accounts/:accountId/deposits` — deposit `{ "amountPaise": 500 }`.
- `POST /transfers` — transfer `{ "fromAccountId": "…", "toAccountId": "…", "amountPaise": 125 }`.

An insufficient-funds transfer returns `409` and leaves both balances unchanged. Invalid amounts return `400`; unknown accounts return `404`.

## Design and limitations

The Express controller delegates to `WalletService`, which uses the `AccountRepository` abstraction. The provided repository stores accounts in memory; all data resets when the process restarts. Transfers run synchronously within the Node process, so their balance check and two updates are atomic in this implementation. A production version should use a durable database transaction with row locking or equivalent concurrency control. I would also add durable idempotency keys before exposing transfers to clients that retry requests.
