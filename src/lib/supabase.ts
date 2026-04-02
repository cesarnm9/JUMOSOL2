import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Supabase credentials missing. Please check your environment variables.');
}

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder'
);

/**
 * Example usage for Jumosol:
 * 
 * export const getProductionData = async () => {
 *   const { data, error } = await supabase
 *     .from('production_logs')
 *     .select('*')
 *     .order('created_at', { ascending: false });
 *   return { data, error };
 * };
 */
