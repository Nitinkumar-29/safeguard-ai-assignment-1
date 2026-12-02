# Small wallet API

A small TypeScript and Express API for creating wallet accounts, depositing money, transferring between accounts, and reading balances. All amounts are integer paise (for example, `100` paise is 1 rupee); the API does not use floating-point currency values.

## Requirements

- Node.js 18 or newer
- npm

## Install and run

From the project root, install dependencies and start the API:

```sh
npm install
npm start
```

The server listens on `http://localhost:3000`. To use another port in PowerShell:

```powershell
$env:PORT = 4000
npm start
```

Keep the server running in that terminal while you send requests from another terminal. Press `Ctrl+C` to stop it. The repository is in memory, so all accounts and balances are reset when the server stops or restarts.

## API flow

The request flow is:

```text
HTTP request -> Express route -> WalletController -> WalletService -> AccountRepository -> in-memory Map
```

The controller maps HTTP inputs and outputs, the service enforces wallet rules, and the repository stores account data. `AccountRepository` can be replaced with a database-backed implementation later.

## Try the full flow (PowerShell)

Run each request in a PowerShell terminal while the server is running. These examples create two accounts, fund one, transfer money, and read both balances.

### 1. Create a sender account

```powershell
$sender = Invoke-RestMethod -Method Post -Uri http://localhost:3000/accounts
$sender
```

Expected response (the `id` will be a generated UUID):

```json
{
  "id": "generated-account-id",
  "balancePaise": 0
}
```

### 2. Create a recipient account

```powershell
$recipient = Invoke-RestMethod -Method Post -Uri http://localhost:3000/accounts
$recipient
```

It also starts with `balancePaise` equal to `0`.

### 3. Deposit 5,000 paise into the sender

```powershell
$depositBody = @{ amountPaise = 5000 } | ConvertTo-Json
Invoke-RestMethod -Method Post `
  -Uri "http://localhost:3000/accounts/$($sender.id)/deposits" `
  -ContentType 'application/json' `
  -Body $depositBody
```

Expected response: the sender account with `balancePaise` equal to `5000`.

### 4. Transfer 1,250 paise to the recipient

```powershell
$transferBody = @{
  fromAccountId = $sender.id
  toAccountId = $recipient.id
  amountPaise = 1250
} | ConvertTo-Json

Invoke-RestMethod -Method Post `
  -Uri http://localhost:3000/transfers `
  -ContentType 'application/json' `
  -Body $transferBody
```

Expected response contains both updated accounts: the sender has `3750` paise and the recipient has `1250` paise. The total remains `5000` paise.

### 5. Read balances

```powershell
Invoke-RestMethod -Method Get -Uri "http://localhost:3000/accounts/$($sender.id)"
Invoke-RestMethod -Method Get -Uri "http://localhost:3000/accounts/$($recipient.id)"
```

Each response is an account object with its current `id` and `balancePaise`.

## Try the API with curl

With the server running, send these requests from a terminal. Copy each generated account `id` from the first two responses and replace `SENDER_ID` and `RECIPIENT_ID` below with those values.

Create two accounts:

```sh
curl -X POST http://localhost:3000/accounts
curl -X POST http://localhost:3000/accounts
```

Deposit 5,000 paise, then transfer 1,250 paise:

```sh
curl -X POST http://localhost:3000/accounts/SENDER_ID/deposits \
  -H 'Content-Type: application/json' \
  -d '{"amountPaise":5000}'

curl -X POST http://localhost:3000/transfers \
  -H 'Content-Type: application/json' \
  -d '{"fromAccountId":"SENDER_ID","toAccountId":"RECIPIENT_ID","amountPaise":1250}'
```

Read both balances:

```sh
curl http://localhost:3000/accounts/SENDER_ID
curl http://localhost:3000/accounts/RECIPIENT_ID
```

The expected balances are `3750` paise for the sender and `1250` paise for the recipient. To check the insufficient-funds response, try transferring `4000` paise from the sender; the API responds with HTTP `409` and `{ "error": "Insufficient funds" }`, and leaves both balances unchanged.

## Postman collection

Import [`postman/Wallet API.postman_collection.json`](postman/Wallet%20API.postman_collection.json) into Postman. Set the collection variable `baseUrl` if the API is not at `http://localhost:3000`, then run the requests in order from the **Wallet API flow** folder. The create-account requests save account IDs to collection variables automatically. The collection covers creating accounts, depositing, transferring, reading both balances, and verifying that an overdraft is refused.

## Endpoints

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/accounts` | Create an account with a zero balance. |
| `GET` | `/accounts/:accountId` | Read an account and its balance. |
| `POST` | `/accounts/:accountId/deposits` | Deposit `{ "amountPaise": 500 }`. |
| `POST` | `/transfers` | Transfer `{ "fromAccountId": "sender-id", "toAccountId": "recipient-id", "amountPaise": 125 }`. |

Amounts must be positive safe integers. A transfer from an account to itself is rejected. A transfer that exceeds the sender's balance is refused and leaves both balances unchanged.

## Errors

Errors are returned as JSON in the form `{ "error": "message" }`.

| Status | Meaning |
| --- | --- |
| `400` | Invalid JSON, invalid amount, same source and destination, or balance would exceed the supported integer range. |
| `404` | The requested account does not exist. |
| `409` | The sender does not have enough funds for the transfer. |
| `500` | Unexpected server error. |

## Tests and type checking

Run the test suite:

```sh
npm test
```

The tests cover a successful transfer, an insufficient-funds transfer (including checking that neither balance changes), and concurrent in-process transfers that preserve the total balance.

Run the TypeScript compiler without generating output:

```sh
npm run typecheck
```

## Design notes and next improvement

Transfers validate both accounts and update balances synchronously within one Node.js process. This keeps the check and updates together for this in-memory example. The implementation is not durable: data resets at restart, and this is not a substitute for a database transaction if the service runs across processes or needs crash recovery. With more time, I would move accounts to a database and make each transfer a database transaction; I would also add persistent idempotency keys for safe client retries.
