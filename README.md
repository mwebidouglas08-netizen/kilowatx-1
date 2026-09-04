# KilowattX

**Decentralizing energy access across Africa.**

KilowattX is a blockchain and IoT-powered platform that makes clean energy transparent, verifiable, and accessible. We connect underserved communities with verified solar providers, enabling real-time energy monitoring, fractional solar investments, and automated, trustless payments.

🌐 **Live Platform:** [kilowatx-1-nine.vercel.app](https://kilowatx-1-nine.vercel.app)

---

## 💡 About the Project

Over 600 million people in Africa lack reliable electricity, and those who do have it often face opaque billing and unpredictable outages. At the same time, local solar installers struggle with high equipment costs and a lack of trust in maintenance services.

KilowattX solves this by building a unified ecosystem:
- **For Users:** Transparent, prepaid energy access with real-time usage tracking.
- **For Solar Companies:** A B2B collaboration hub for bulk equipment procurement, lead sharing, and co-investment.
- **For Technicians:** An escrow-backed maintenance marketplace that guarantees fair pay for completed work.
- **For the Planet:** An aggregated "Carbon Vault" that turns verified micro-grid energy data into tradeable carbon credits.

---

## 🚀 Key Features

- **Energy Dashboard:** Real-time tracking of consumption, spending trends, and carbon savings.
- **Solar Collaboration Hub:** A verified directory of 90+ solar companies with co-investment and referral tools.
- **KilowattX Care:** A trust-based maintenance booking system with secure escrow payments.
- **B2B Bulk Buy:** Group procurement pools that help small installers unlock wholesale pricing on solar hardware.
- **Carbon Vault:** Aggregates small-scale solar generation into verifiable, tradeable carbon credits for corporate buyers.

---

## 🛠️ Tech Stack

- **Frontend:** Next.js 14, React, TypeScript, Tailwind CSS
- **Web3 / Blockchain:** Wagmi, Viem, Solidity (Base Sepolia)
- **Backend:** Python, FastAPI, PostgreSQL (Deployed on Render)
- **IoT & Hardware:** ESP32 Smart Meters, MQTT Protocol
- **Payments:** Safaricom M-Pesa (Daraja API), Stablecoin integration
- **Hosting:** Vercel (Frontend), Render (Backend)

---

## 📂 Project Structure

Here is a simplified overview of the codebase to help you navigate the project:

```text
kilowatx-1/
├── web/                          # Next.js Frontend Application
│   ├── src/
│   │   ├── app/                  # App Router Pages
│   │   │   ├── page.tsx          # Homepage
│   │   │   ├── dashboard/        # User energy monitoring dashboard
│   │   │   ├── solar/            # Solar partner directory & co-investment
│   │   │   ├── care/             # Maintenance booking (User & Technician portals)
│   │   │   ├── bulkbuy/          # B2B equipment procurement pools
│   │   │   ├── carbon/           # Carbon credit aggregation & marketplace
│   │   │   ├── nfts/             # Fractional solar ownership
│   │   │   ├── dao/              # Community energy governance
│   │   │   └── utility/          # Kenya Power (KPLC) integration
│   │   ├── components/           # Reusable UI components (Navbar, Modals, Charts)
│   │   ├── hooks/                # Custom React hooks (e.g., wallet balance)
│   │   └── lib/                  # Utilities, Web3 config, and local data stores
│   ├── next.config.js            # Next.js configuration (image domains, webpack)
│   ├── tailwind.config.js        # Styling and custom animations
│   └── package.json              # Frontend dependencies
│
├── backend/                      # Python FastAPI Backend (Separate Repo/Directory)
│   ├── app/
│   │   ├── api/                  # REST API endpoints
│   │   ├── models/               # Database models (SQLAlchemy)
│   │   └── database.py           # Database connection setup
│   └── requirements.txt          # Backend dependencies
│
└── README.md                     # This file
