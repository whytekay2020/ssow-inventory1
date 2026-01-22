import express from 'express';
import { supabase } from '../db/database';

const router = express.Router();

// Get settings
router.get('/', async (req, res, next) => {
  try {
    const { data: settings, error } = await supabase
      .from('app_settings')
      .select('*')
      .eq('id', 1)
      .single();

    if (error || !settings) {
      return res.json({
        ownerName: '',
        ownerPhoneNumber: '',
        enableWhatsAppAlerts: false
      });
    }
    res.json({
      ownerName: settings.ownerName || '',
      ownerPhoneNumber: settings.ownerPhoneNumber || '',
      enableWhatsAppAlerts: Boolean(settings.enableWhatsAppAlerts)
    });
  } catch (error) {
    next(error);
  }
});

// Update settings
router.put('/', async (req, res, next) => {
  try {
    const { ownerName, ownerPhoneNumber, enableWhatsAppAlerts } = req.body;

    const { data: updated, error } = await supabase
      .from('app_settings')
      .update({
        ownerName: ownerName || '',
        ownerPhoneNumber: ownerPhoneNumber || '',
        enableWhatsAppAlerts: !!enableWhatsAppAlerts,
        updatedAt: new Date().toISOString()
      })
      .eq('id', 1)
      .select()
      .single();

    if (error) throw error;

    res.json({
      ownerName: updated.ownerName || '',
      ownerPhoneNumber: updated.ownerPhoneNumber || '',
      enableWhatsAppAlerts: Boolean(updated.enableWhatsAppAlerts)
    });
  } catch (error) {
    next(error);
  }
});

export default router;
