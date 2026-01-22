import express from 'express';
import { supabase } from '../db/database';

const router = express.Router();

// Get all transactions
router.get('/', async (req, res, next) => {
  try {
    const { productId, type, startDate, endDate } = req.query;
    let query = supabase.from('transactions').select('*');

    if (productId) {
      query = query.eq('productId', productId);
    }
    if (type) {
      query = query.eq('type', type);
    }
    if (startDate) {
      query = query.gte('date', startDate);
    }
    if (endDate) {
      query = query.lte('date', endDate);
    }

    const { data, error } = await query.order('date', { ascending: false });

    if (error) throw error;
    res.json(data);
  } catch (error) {
    next(error);
  }
});

// Get single transaction
router.get('/:id', async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .eq('id', req.params.id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return res.status(404).json({ error: 'Transaction not found' });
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

// Create transaction
router.post('/', async (req, res, next) => {
  try {
    const {
      id,
      productId,
      type,
      quantity,
      cartonQuantity,
      unitCost,
      sellingPrice,
      date,
      supplierId,
      reason
    } = req.body;

    // Fetch item first to get current stock and piecesPerCarton
    const { data: item, error: itemError } = await supabase
      .from('inventory_items')
      .select('*')
      .eq('id', productId)
      .single();

    if (itemError || !item) {
      return res.status(404).json({ error: 'Product not found' });
    }

    let finalQuantity = quantity;

    // If cartonQuantity is provided, ensure finalQuantity reflects it
    if (cartonQuantity > 0 && item.piecesPerCarton > 0) {
      if (!finalQuantity) {
        finalQuantity = cartonQuantity * item.piecesPerCarton;
      }
    }

    const validSupplierId = await validateSupplier(supplierId);

    // Create transaction
    const { data: transaction, error: txError } = await supabase
      .from('transactions')
      .insert({
        id, productId, type, quantity: finalQuantity, cartonQuantity: cartonQuantity || 0,
        unitCost, sellingPrice: sellingPrice || null,
        date: date || new Date().toISOString(), supplierId: validSupplierId, reason: reason || null
      })
      .select()
      .single();

    if (txError) throw txError;

    // Update inventory item stock levels
    let newStock = item.totalStock;
    let newRevenue = item.totalRevenue;
    let newCost = item.totalCost;

    if (type === 'IN') {
      newStock += finalQuantity;
      newCost += (unitCost * finalQuantity);
    } else if (type === 'OUT') {
      newStock = Math.max(0, newStock - finalQuantity);
      newRevenue += ((sellingPrice || 0) * finalQuantity);
    } else if (type === 'ADJUSTMENT') {
      const isIncrease = reason?.includes('+') || finalQuantity > 0;
      if (isIncrease) {
        newStock += Math.abs(finalQuantity);
        newCost += (unitCost * Math.abs(finalQuantity));
      } else {
        newStock = Math.max(0, newStock - Math.abs(finalQuantity));
        newCost = Math.max(0, newCost - (unitCost * Math.abs(finalQuantity)));
      }
    }

    // Recalculate cartons count
    const newCartons = item.piecesPerCarton > 0 ? Math.floor(newStock / item.piecesPerCarton) : 0;

    const { error: updateError } = await supabase
      .from('inventory_items')
      .update({
        totalStock: newStock,
        cartons: newCartons,
        totalRevenue: newRevenue,
        totalCost: newCost,
        updatedAt: new Date().toISOString()
      })
      .eq('id', productId);

    if (updateError) throw updateError;

    res.status(201).json(transaction);
  } catch (error) {
    next(error);
  }
});

// Delete transaction
router.delete('/:id', async (req, res, next) => {
  try {
    const { error } = await supabase
      .from('transactions')
      .delete()
      .eq('id', req.params.id);

    if (error) throw error;
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

export default router;
