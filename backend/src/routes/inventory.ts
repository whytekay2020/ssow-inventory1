import express from 'express';
import { supabase } from '../db/database';

const router = express.Router();

// Get all inventory items
router.get('/', async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from('inventory_items')
      .select('*')
      .order('createdAt', { ascending: false });

    if (error) throw error;
    res.json(data);
  } catch (error) {
    next(error);
  }
});

// Get single inventory item
router.get('/:id', async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from('inventory_items')
      .select('*')
      .eq('id', req.params.id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return res.status(404).json({ error: 'Item not found' });
      throw error;
    }
    res.json(data);
  } catch (error) {
    next(error);
  }
});

// Helper to validate supplier
async function validateSupplier(id: string | undefined | null): Promise<string | null> {
  if (!id || typeof id !== 'string' || !id.trim()) return null;

  try {
    const { data, error } = await supabase
      .from('suppliers')
      .select('id')
      .eq('id', id)
      .single();

    return data ? id : null;
  } catch (e) {
    console.error('Error validating supplier:', e);
    return null;
  }
}

// Create inventory item
router.post('/', async (req, res, next) => {
  try {
    const {
      id,
      name,
      sku,
      description,
      image,
      category,
      unitCost,
      sellingPrice,
      lowStockThreshold,
      supplierId,
      totalStock,
      totalRevenue,
      totalCost,
      cartons,
      piecesPerCarton,
      cbm,
      costInNls,
      cartonPrice,
      dateAdded
    } = req.body;

    const validSupplierId = await validateSupplier(supplierId);

    const { data, error } = await supabase
      .from('inventory_items')
      .insert({
        id, name, sku, description, image: image || null, category, unitCost, sellingPrice,
        lowStockThreshold, supplierId: validSupplierId, totalStock: totalStock || 0,
        totalRevenue: totalRevenue || 0, totalCost: totalCost || 0,
        cartons: cartons || 0, piecesPerCarton: piecesPerCarton || 0,
        cbm: cbm || 0, costInNls: costInNls || 0, cartonPrice: cartonPrice || 0,
        dateAdded: dateAdded || new Date().toISOString()
      })
      .select()
      .single();

    if (error) throw error;
    res.status(201).json(data);
  } catch (error: any) {
    if (error.code === '23505') { // Postgres code for unique violation
      return res.status(400).json({ error: 'SKU already exists' });
    }
    next(error);
  }
});

// Update inventory item
router.put('/:id', async (req, res, next) => {
  try {
    const {
      name,
      sku,
      description,
      image,
      category,
      unitCost,
      sellingPrice,
      lowStockThreshold,
      supplierId,
      cartons,
      piecesPerCarton,
      cbm,
      costInNls,
      cartonPrice
    } = req.body;

    const validSupplierId = await validateSupplier(supplierId);

    const { data, error } = await supabase
      .from('inventory_items')
      .update({
        name, sku, description, image: image || null, category,
        unitCost, sellingPrice, lowStockThreshold, supplierId: validSupplierId,
        cartons: cartons || 0, piecesPerCarton: piecesPerCarton || 0,
        cbm: cbm || 0, costInNls: costInNls || 0, cartonPrice: cartonPrice || 0,
        updatedAt: new Date().toISOString()
      })
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) throw error;
    res.json(data);
  } catch (error: any) {
    if (error.code === '23505') {
      return res.status(400).json({ error: 'SKU already exists' });
    }
    next(error);
  }
});

// Update stock levels (for transactions)
router.patch('/:id/stock', async (req, res, next) => {
  try {
    const { totalStock, totalRevenue, totalCost } = req.body;

    const { data, error } = await supabase
      .from('inventory_items')
      .update({
        totalStock,
        totalRevenue: totalRevenue || 0,
        totalCost: totalCost || 0,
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

// Delete inventory item
router.delete('/:id', async (req, res, next) => {
  try {
    const { error } = await supabase
      .from('inventory_items')
      .delete()
      .eq('id', req.params.id);

    if (error) throw error;
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

export default router;
