import express from 'express';
import { supabase } from '../db/database';

const router = express.Router();

// Get all suppliers
router.get('/', async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from('suppliers')
      .select('*')
      .order('name');

    if (error) throw error;
    res.json(data);
  } catch (error) {
    next(error);
  }
});

// Get single supplier
router.get('/:id', async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from('suppliers')
      .select('*')
      .eq('id', req.params.id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return res.status(404).json({ error: 'Supplier not found' });
      throw error;
    }
    res.json(data);
  } catch (error) {
    next(error);
  }
});

// Create supplier
router.post('/', async (req, res, next) => {
  try {
    const {
      id,
      name,
      email,
      phone,
      contactPerson,
      address,
      performanceRating,
      averageDeliveryDays
    } = req.body;

    const { data, error } = await supabase
      .from('suppliers')
      .insert({
        id, name, email, phone, contactPerson: contactPerson || null,
        address: address || null, performanceRating: performanceRating || 0,
        averageDeliveryDays: averageDeliveryDays || 0
      })
      .select()
      .single();

    if (error) throw error;
    res.status(201).json(data);
  } catch (error) {
    next(error);
  }
});

// Update supplier
router.put('/:id', async (req, res, next) => {
  try {
    const {
      name,
      email,
      phone,
      contactPerson,
      address,
      performanceRating,
      averageDeliveryDays
    } = req.body;

    const { data, error } = await supabase
      .from('suppliers')
      .update({
        name, email, phone, contactPerson: contactPerson || null,
        address: address || null, performanceRating: performanceRating || 0,
        averageDeliveryDays: averageDeliveryDays || 0,
        updatedAt: new Date().toISOString()
      })
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) throw error;
    res.json(data);
  } catch (error) {
    next(error);
  }
});

// Delete supplier
router.delete('/:id', async (req, res, next) => {
  try {
    const { error } = await supabase
      .from('suppliers')
      .delete()
      .eq('id', req.params.id);

    if (error) throw error;
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

export default router;
