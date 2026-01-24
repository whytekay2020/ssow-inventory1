import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import inventoryRoutes from './routes/inventory';
import supplierRoutes from './routes/suppliers';
import transactionRoutes from './routes/transactions';
import reportRoutes from './routes/reports';
import settingsRoutes from './routes/settings';
import backupRoutes from './routes/backup';
import { supabase } from './db/database';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// In-memory log for debugging
const debugLogs: string[] = [];
const addDebugLog = (msg: string) => {
  debugLogs.push(`[${new Date().toISOString()}] ${msg}`);
  if (debugLogs.length > 50) debugLogs.shift();
};

// Middleware
app.use(cors({
  origin: [
    'http://localhost:5173',
    'http://localhost:3000',
    'http://localhost:3001',
    'https://ssow-inventory1.vercel.app',
    process.env.FRONTEND_URL || ''
  ].filter(Boolean),
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging middleware
app.use((req, res, next) => {
  addDebugLog(`${req.method} ${req.url}`);
  next();
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'SmartStock AI Backend API' });
});

// Debug logs route
app.get('/api/debug-errors', (req, res) => {
  res.json({ logs: debugLogs });
});

// Database connection test
app.get('/api/db-test', async (req, res) => {
  try {
    if (!supabase) {
      return res.status(500).json({ status: 'error', message: 'Supabase client not initialized. Check your environment variables.' });
    }
    const { data, error } = await supabase.from('inventory_items').select('count', { count: 'exact', head: true });
    if (error) throw error;
    res.json({ status: 'ok', message: 'Supabase connection successful', itemCount: data });
  } catch (error: any) {
    console.error('Database Test Error:', error);
    res.status(500).json({
      status: 'error',
      message: error.message,
      code: error.code,
      details: error.hint || error.details || 'No additional details'
    });
  }
});

// Routes
app.use('/api/inventory', inventoryRoutes);
app.use('/api/suppliers', supplierRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/backup', backupRoutes);

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  const errorMsg = `🔴 ERROR: ${req.method} ${req.url} - ${err.message} (${err.code})`;
  addDebugLog(errorMsg);

  // Log to file for deep debugging
  const logEntry = `[${new Date().toISOString()}] ${req.method} ${req.url}\nError: ${err.message}\nCode: ${err.code}\nStack: ${err.stack}\n\n`;
  fs.appendFileSync(path.join(__dirname, '../debug.log'), logEntry);

  console.error('🔴 Backend Error:', {
    message: err.message,
    code: err.code,
    stack: err.stack,
    path: req.path
  });
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
    code: err.code,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// Export for Vercel
export default app;

if (process.env.NODE_ENV !== 'production' || !process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`📊 API Health: http://localhost:${PORT}/api/health`);
  });
}
