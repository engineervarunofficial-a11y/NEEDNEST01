# NEEDNEST — Give More. Waste Less.

NEEDNEST is a full-stack community-powered donation redistribution platform connecting individual donors, recipients, verified NGOs, and human administrators with a transparent multi-agent AI governance layer.

## Quick Start in VS Code (Beginner Guide)

1. Open the `NEEDNEST-fixed` folder in VS Code.
2. Open the VS Code Terminal (`Ctrl + ~`).
3. Run:
   ```bash
   npm run dev
   ```
4. Open Google Chrome and go to:
   **http://localhost:5173**

> Note: Dependencies, database tables (`backend/prisma/dev.db`), and clearly labelled demo accounts/listings are already set up. If you ever want to reset the demo database, run:
> ```bash
> npm run db:setup
> ```

## Demo Login Accounts (Clearly Labelled)

| Role | Email | Password |
| --- | --- | --- |
| Donor / Individual | `ananya.donor@neednest.example` | `DonorPass123!` |
| Verified NGO | `care@neednest.example` | `NgoPass123!` |
| Pending NGO | `harbor@neednest.example` | `NgoPass123!` |
| Administrator + AI Governance | `admin@neednest.example` | `AdminPass123!` |

## Optional Live AI & Email Keys

Edit `backend/.env` (never commit `.env` to Git):
- Add `GEMINI_API_KEY` or `OPENAI_API_KEY` to enable live LLM responses. Without a key, NEEDNEST automatically uses its **Local Intelligent Demo Mode**.
- Add `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `SMTP_FROM` to send optional email notifications alongside in-app notifications.

## Running Tests

```bash
npm test
```

## Production Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for step-by-step instructions for PostgreSQL (Neon/Supabase/Render), Render/Railway backend hosting, and Vercel frontend hosting.
