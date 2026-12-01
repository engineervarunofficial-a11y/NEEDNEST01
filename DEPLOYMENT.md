# NEEDNEST Deployment Guide (PostgreSQL + Render + Vercel)

Locally, NEEDNEST uses zero-config SQLite (`backend/prisma/schema.prisma`) so you can run everything in VS Code without installing a database server. For production, use **managed PostgreSQL** with `backend/prisma/schema.postgresql.prisma`.

## 1. Provision Managed PostgreSQL
Create a PostgreSQL database on **Neon**, **Supabase**, **Railway**, or **Render PostgreSQL** and copy the connection string (`postgresql://USER:PASSWORD@HOST:5432/DBNAME?sslmode=require`).

## 2. Deploy the Backend (Render or Railway)
1. Push your repository to GitHub (`.env` and `dev.db` are ignored by `.gitignore`).
2. Create a **Web Service** pointing to the `backend` directory (or use the included root `render.yaml`).
3. Set these **Environment Variables** on your backend host:
   - `NODE_ENV=production`
   - `DATABASE_URL=postgresql://...`
   - `JWT_SECRET=<generate a long 64-character random string>`
   - `FRONTEND_URL=https://your-frontend.vercel.app`
   - Optional: `GEMINI_API_KEY` or `OPENAI_API_KEY`
   - Optional: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`
4. **Build Command**:
   ```bash
   npm install && npx prisma generate --schema=prisma/schema.postgresql.prisma && npx prisma db push --schema=prisma/schema.postgresql.prisma
   ```
   *(Or after generating migrations, use `npx prisma migrate deploy --schema=prisma/schema.postgresql.prisma`.)*
5. **Seed Demo Data (Optional)**:
   ```bash
   node prisma/seed.js
   ```
6. **Start Command**:
   ```bash
   npm start
   ```

## 3. Deploy the Frontend (Vercel)
1. Import the project into **Vercel** and set the **Root Directory** to `frontend`.
2. Add Environment Variable:
   - `VITE_API_BASE_URL=https://your-backend-service.onrender.com`
3. **Build Command**: `npm run build`
4. **Output Directory**: `dist`
5. `frontend/vercel.json` is already included so React Router routes work on refresh.
