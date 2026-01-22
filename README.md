## SmartStock AI - Inventory Management System

A full inventory management system with AI-powered insights, built with React (Vite) on the frontend and Node.js/Express + SQLite on the backend.

### Features

- **Inventory Management**: Products, stock levels, and transactions
- **AI Insights (Gemini)**: Low-stock alerts and recommendations
- **Supplier Management**: Track supplier performance and stock value
- **Custom Reports**: Save and export custom inventory/sales reports
- **WhatsApp Alerts**: Sales alerts to the owner’s phone
- **Persistent Storage**: SQLite database instead of browser localStorage

### Prerequisites

- Node.js 18+ and npm
- A Gemini API key

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env   # or create .env manually
```

Edit `.env` to set:

```env
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
GEMINI_API_KEY=your_gemini_api_key_here
```

Then start the backend:

```bash
npm run dev
```

Backend will run at `http://localhost:5000`.

### 2. Frontend Setup

From the project root:

```bash
npm install
```

Create `.env.local` in the root directory:

```env
VITE_API_URL=http://localhost:5000/api
VITE_GEMINI_API_KEY=your_gemini_api_key_here
```

**Important:** 
- Replace `your_gemini_api_key_here` with your actual Google Gemini API key
- Get your API key from: https://aistudio.google.com/apikey
- The `.env.local` file should be in the root directory (same level as `package.json`)
- After creating/updating `.env.local`, restart the dev server (`npm run dev`)

Start the frontend:

```bash
npm run dev
```

Frontend will be at `http://localhost:3000`.

### 3. Project Structure

- `backend/` – Express + SQLite API
  - `src/db/` – database connection and schema
  - `src/routes/` – REST endpoints (inventory, suppliers, transactions, reports, settings)
  - `src/server.ts` – main server entry
- `services/api.ts` – frontend API client
- `App.tsx` – main React app, now wired to the backend

### 4. Data Backup & Protection

**⚠️ IMPORTANT: Protect Your Data**

The app includes multiple backup mechanisms to prevent data loss:

1. **Automatic Backups**
   - Data is automatically backed up to localStorage every 10 minutes
   - Database backups can be created manually via Settings → Backup & Restore

2. **Manual Backups**
   - Go to **Settings** → **Backup & Restore**
   - Click **"Export Backup"** to download a JSON file with all your data
   - Store backups in a safe location (cloud storage, external drive)

3. **Database Backups**
   - Server-side backups are stored in `backend/backups/`
   - Create backups before updating the app or system

4. **Restore Data**
   - Use **"Import Backup"** to restore from a previously exported JSON file
   - Data will sync to the backend automatically when restored

**Before App Updates:**
1. Export a backup from Settings
2. Create a database backup (if backend is running)
3. Store backups in a safe location
4. After update, import the backup if data is missing

### 5. Common Issues

- **Frontend shows “Error Loading Data”**:
  - Ensure `npm run dev` is running in `backend/`
  - Check that `VITE_API_URL` matches the backend URL
- **Gemini errors**:
  - Confirm `GEMINI_API_KEY` is valid in both `.env` (backend) and `.env.local` (frontend)

### 5. Production Builds

Backend:

```bash
cd backend
npm run build
npm start
```

Frontend:

```bash
npm run build
```
