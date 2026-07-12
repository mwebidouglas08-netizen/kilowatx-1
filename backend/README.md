# KilowattX Backend

Production-ready Python FastAPI backend for the KilowattX decentralized energy platform.

## Features

- **IoT Smart Metering Oracle** - Bridges physical meter data to blockchain
- **M-Pesa Integration** - Safaricom Daraja API for mobile money payments
- **Kenya Power Integration** - Prepaid token generation
- **Automated Payments** - Background keeper for auto top-ups
- **Carbon Credit Generation** - Calculates and mints carbon credits
- **Real-time Dashboard API** - WebSocket support for live data

## Tech Stack

- **Framework:** FastAPI (Python 3.11+)
- **Database:** PostgreSQL (async via SQLAlchemy)
- **Cache:** Redis
- **Blockchain:** Web3.py (Base Sepolia testnet)
- **Background Tasks:** APScheduler

## Local Development

1. Clone the repository
2. Create a virtual environment: `python -m venv venv`
3. Activate it: `source venv/bin/activate` (Linux/Mac) or `venv\Scripts\activate` (Windows)
4. Install dependencies: `pip install -r requirements.txt`
5. Copy `.env.example` to `.env` and fill in your values
6. Run the server: `uvicorn app.main:app --reload`
7. Visit `http://localhost:8000/docs` for API documentation

## Deployment on Render

1. Push this code to GitHub
2. Go to [Render Dashboard](https://dashboard.render.com)
3. Click "New +" → "Web Service"
4. Connect your GitHub repository
5. Render will detect the `render.yaml` and auto-configure
6. Add environment variables in the Render dashboard
7. Deploy!

## API Endpoints

### Dashboard
- `GET /api/v1/dashboard/balance/{wallet_address}` - Get energy balance
- `GET /api/v1/dashboard/meters/{user_id}` - Get user's meters
- `GET /api/v1/dashboard/transactions/{user_id}` - Get transaction history
- `GET /api/v1/dashboard/carbon/{user_id}` - Get carbon impact

### IoT
- `POST /api/v1/iot/reading` - Receive meter telemetry
- `POST /api/v1/iot/readings/batch` - Batch meter readings

### Oracle
- `GET /api/v1/oracle/status` - Oracle service status
- `POST /api/v1/oracle/topup` - Oracle-initiated top-up
- `GET /api/v1/oracle/balance/{meter_id}` - Meter balance

### M-Pesa
- `POST /api/v1/mpesa/stk-push` - Initiate STK Push
- `POST /api/v1/mpesa/callback` - M-Pesa callback (Safaricom)
- `GET /api/v1/mpesa/status/{checkout_request_id}` - Check status

### Utility
- `POST /api/v1/utility/purchase` - Purchase utility token
- `GET /api/v1/utility/providers` - List providers

## Environment Variables

See `.env.example` for all required variables.

## License

© 2026 KilowattX. All rights reserved.
