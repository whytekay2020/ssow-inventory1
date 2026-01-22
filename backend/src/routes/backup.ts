import express from 'express';
import { supabase } from '../db/database';

const router = express.Router();

// Get all data for backup
router.get('/export', async (req, res, next) => {
  try {
    const [
      { data: items },
      { data: suppliers },
      { data: transactions },
      { data: reports },
      { data: settings }
    ] = await Promise.all([
      supabase.from('inventory_items').select('*'),
      supabase.from('suppliers').select('*'),
      supabase.from('transactions').select('*'),
      supabase.from('custom_reports').select('*'),
      supabase.from('app_settings').select('*').eq('id', 1).single(),
    ]);

    const backup = {
      version: '1.0',
      timestamp: new Date().toISOString(),
      items: items || [],
      suppliers: suppliers || [],
      transactions: transactions || [],
      reports: (reports || []).map((r: any) => ({
        ...r,
        columns: typeof r.columns === 'string' ? JSON.parse(r.columns) : r.columns,
        filters: r.filters ? (typeof r.filters === 'string' ? JSON.parse(r.filters) : r.filters) : {},
      })),
      settings: settings ? {
        ownerName: settings.ownerName || '',
        ownerPhoneNumber: settings.ownerPhoneNumber || '',
        enableWhatsAppAlerts: Boolean(settings.enableWhatsAppAlerts),
      } : {
        ownerName: '',
        ownerPhoneNumber: '',
        enableWhatsAppAlerts: false,
      },
    };

    res.json(backup);
  } catch (error) {
    next(error);
  }
});

// NOTE: Local file backups (SQLite copy) are no longer primary since we moved to Supabase.
// I'll keep the placeholders but they won't work for Supabase data.
router.post('/create-file', async (req, res, next) => {
  res.status(501).json({ error: 'Local file backup is not supported for cloud database. Use Supabase backups instead.' });
});

router.get('/list', async (req, res, next) => {
  res.json({ backups: [], message: 'Use Supabase dashboard for database backups.' });
});

export default router;
