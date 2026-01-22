import express from 'express';
import { supabase } from '../db/database';

const router = express.Router();

// Get all custom reports
router.get('/', async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from('custom_reports')
      .select('*')
      .order('createdAt', { ascending: false });

    if (error) throw error;

    res.json(data.map((r: any) => ({
      ...r,
      columns: typeof r.columns === 'string' ? JSON.parse(r.columns) : r.columns,
      filters: r.filters ? (typeof r.filters === 'string' ? JSON.parse(r.filters) : r.filters) : {}
    })));
  } catch (error) {
    next(error);
  }
});

// Get single report
router.get('/:id', async (req, res, next) => {
  try {
    const { data: report, error } = await supabase
      .from('custom_reports')
      .select('*')
      .eq('id', req.params.id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return res.status(404).json({ error: 'Report not found' });
      throw error;
    }

    res.json({
      ...report,
      columns: typeof report.columns === 'string' ? JSON.parse(report.columns) : report.columns,
      filters: report.filters ? (typeof report.filters === 'string' ? JSON.parse(report.filters) : report.filters) : {}
    });
  } catch (error) {
    next(error);
  }
});

// Create or update report
router.post('/', async (req, res, next) => {
  try {
    const {
      id,
      name,
      baseType,
      columns,
      filters,
      sortBy,
      sortOrder
    } = req.body;

    const { data: existing } = await supabase
      .from('custom_reports')
      .select('id')
      .eq('id', id)
      .single();

    let result;
    if (existing) {
      const { data, error } = await supabase
        .from('custom_reports')
        .update({
          name,
          baseType,
          columns: JSON.stringify(columns),
          filters: JSON.stringify(filters || {}),
          sortBy: sortBy || null,
          sortOrder: sortOrder || null,
          updatedAt: new Date().toISOString()
        })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      result = data;
    } else {
      const { data, error } = await supabase
        .from('custom_reports')
        .insert({
          id,
          name,
          baseType,
          columns: JSON.stringify(columns),
          filters: JSON.stringify(filters || {}),
          sortBy: sortBy || null,
          sortOrder: sortOrder || null
        })
        .select()
        .single();
      if (error) throw error;
      result = data;
    }

    res.status(existing ? 200 : 201).json({
      ...result,
      columns: typeof result.columns === 'string' ? JSON.parse(result.columns) : result.columns,
      filters: result.filters ? (typeof result.filters === 'string' ? JSON.parse(result.filters) : result.filters) : {}
    });
  } catch (error) {
    next(error);
  }
});

// Delete report
router.delete('/:id', async (req, res, next) => {
  try {
    const { error } = await supabase
      .from('custom_reports')
      .delete()
      .eq('id', req.params.id);

    if (error) throw error;
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

export default router;
