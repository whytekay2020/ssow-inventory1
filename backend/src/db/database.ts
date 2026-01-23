import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '';
const supabaseKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseKey) {
  console.error('CRITICAL: Supabase credentials missing!');
  console.error('Please set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in backend/.env');
}

export const supabase = (supabaseUrl && supabaseKey)
  ? createClient(supabaseUrl, supabaseKey)
  : null as any;

// Compatibility layer for existing route handlers
// NOTE: These are basic wrappers. Highly complex SQL might need individual refactoring.

export const dbAll = async (query: string, params: any[] = []): Promise<any[]> => {
  // This is a naive implementation since Supabase is not a raw SQL client.
  // We will refactor the routes to use the supabase client directly instead.
  // For now, we export this but it will likely be unused as we refactor.
  console.warn('dbAll called with query:', query);
  throw new Error('Raw SQL queries are not supported with Supabase client. Please refactor to use supabase.from().');
};

export const dbGet = async (query: string, params: any[] = []): Promise<any> => {
  console.warn('dbGet called with query:', query);
  throw new Error('Raw SQL queries are not supported with Supabase client. Please refactor to use supabase.from().');
};

export const dbRun = async (query: string, params: any[] = []): Promise<any> => {
  console.warn('dbRun called with query:', query);
  throw new Error('Raw SQL queries are not supported with Supabase client. Please refactor to use supabase.from().');
};

export default supabase;
