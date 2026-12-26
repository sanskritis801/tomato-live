# Tomato Live

Backend starter for order creation, payment verification, rider dispatch and live tracking.

## Requirements
- Node.js 20+
- Docker Desktop (or local MongoDB and Redis)

## Setup
```bash
npm install
cp .env.example .env
docker compose up -d
npm run dev
```
API health check: http://localhost:5000/api/health

## Run the dispatch worker
In a second terminal:
```bash
npm run worker
```

## API documentation
Swagger UI is available at http://localhost:5000/docs.

## Evaluation hooks
Set `ENABLE_EVAL_HOOKS=true` to enable `POST /api/eval/actors`.
The required payment webhook secret is configured in `.env.example`; use the supplied value for the evaluator.

## Important implementation notes
- Order creation uses an `Idempotency-Key` and a unique database index.
- Dispatch runs through BullMQ, outside the order HTTP request.
- Rider coordinates are stored in Redis GEO and rider freshness is tracked separately.
- Offer acceptance uses conditional database updates to prevent accepting an expired or already claimed offer.
- Payment webhook signatures are checked against the exact raw request body.
- This is a starter implementation: configure production secrets, TLS, durable Redis, MongoDB replica-set transactions (if enabled), monitoring and deployment-specific limits before production use.
