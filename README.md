## MindTrack+ (local)

This repo was cleaned up to run as two independent apps:

- `frontend` (React + Vite + Tailwind)
- `backend` (Node.js + Express + MySQL + JWT)

### Backend

1) Configure environment:

- Copy `backend/.env.example` → `backend/.env`
- Create a MySQL database (example: `mindtrack`)
- Run `backend/schema.sql` on your database

2) Install + run:

```bash
cd backend
npm install
npm start
```

API runs on `http://localhost:3001/api` (default).

### Frontend

1) Configure environment:

- Copy `frontend/.env.example` → `frontend/.env` (optional; defaults to `http://localhost:3001/api`)

2) Install + run:

```bash
cd frontend
npm install
npm run dev
```

Open the URL shown by Vite (defaults to `http://localhost:5173`).

