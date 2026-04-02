import { supabase } from '@/src/lib/supabase';
import { Worker, Line, Format, Auxiliary, Lot, IncidentCause, FormatMaterial } from '@/src/types';

export const MasterDataService = {
  // Lots
  async getLots(): Promise<Lot[]> {
    console.log('--- [DEBUG] MasterDataService.getLots START ---');
    const { data, error } = await supabase
      .from('lots')
      .select('*')
      .order('lot_number', { ascending: false });
    
    if (error) {
      console.error('--- [DEBUG] MasterDataService.getLots ERROR ---', error);
      throw error;
    }
    console.log('--- [DEBUG] MasterDataService.getLots SUCCESS ---', data?.length || 0, 'records');
    return data || [];
  },

  // Workers
  async getWorkers(): Promise<Worker[]> {
    console.log('--- [DEBUG] MasterDataService.getWorkers START ---');
    const { data, error } = await supabase
      .from('workers')
      .select('*')
      .order('full_name', { ascending: true });
    
    if (error) {
      console.error('--- [DEBUG] MasterDataService.getWorkers ERROR ---', error);
      throw error;
    }
    console.log('--- [DEBUG] MasterDataService.getWorkers SUCCESS ---', data?.length || 0, 'records');
    return data || [];
  },

  async createWorker(worker: Omit<Worker, 'id' | 'created_at'>): Promise<Worker> {
    const { data, error } = await supabase
      .from('workers')
      .insert([worker])
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async updateWorker(id: string, worker: Partial<Worker>): Promise<Worker> {
    const { data, error } = await supabase
      .from('workers')
      .update(worker)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async deleteWorker(id: string): Promise<void> {
    const { error } = await supabase
      .from('workers')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },

  // Lines
  async getLines(): Promise<Line[]> {
    console.log('--- [DEBUG] MasterDataService.getLines START ---');
    const { data, error } = await supabase
      .from('lines')
      .select('*')
      .order('code', { ascending: true });
    
    if (error) {
      console.error('--- [DEBUG] MasterDataService.getLines ERROR ---', error);
      throw error;
    }
    console.log('--- [DEBUG] MasterDataService.getLines SUCCESS ---', data?.length || 0, 'records');
    return data || [];
  },

  async createLine(line: Omit<Line, 'id' | 'created_at'>): Promise<Line> {
    const { data, error } = await supabase
      .from('lines')
      .insert([line])
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async updateLine(id: string, line: Partial<Line>): Promise<Line> {
    const { data, error } = await supabase
      .from('lines')
      .update(line)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async deleteLine(id: string): Promise<void> {
    const { error } = await supabase
      .from('lines')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },

  // Formats
  async getFormats(): Promise<Format[]> {
    console.log('--- [DEBUG] MasterDataService.getFormats START ---');
    const { data, error } = await supabase
      .from('formats')
      .select('*')
      .order('code', { ascending: true });
    
    if (error) {
      console.error('--- [DEBUG] MasterDataService.getFormats ERROR ---', error);
      throw error;
    }
    console.log('--- [DEBUG] MasterDataService.getFormats SUCCESS ---', data?.length || 0, 'records');
    return data || [];
  },

  async createFormat(format: Omit<Format, 'id' | 'created_at'>): Promise<Format> {
    const { data, error } = await supabase
      .from('formats')
      .insert([format])
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async updateFormat(id: string, format: Partial<Format>): Promise<Format> {
    const { data, error } = await supabase
      .from('formats')
      .update(format)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async deleteFormat(id: string): Promise<void> {
    const { error } = await supabase
      .from('formats')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },

  // Auxiliaries
  async getAuxiliaries(): Promise<Auxiliary[]> {
    const { data, error } = await supabase
      .from('auxiliaries')
      .select('*')
      .order('code', { ascending: true });
    
    if (error) throw error;
    return data || [];
  },

  async createAuxiliary(auxiliary: Omit<Auxiliary, 'id' | 'created_at'>): Promise<Auxiliary> {
    const { data, error } = await supabase
      .from('auxiliaries')
      .insert([auxiliary])
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async updateAuxiliary(id: string, auxiliary: Partial<Auxiliary>): Promise<Auxiliary> {
    const { data, error } = await supabase
      .from('auxiliaries')
      .update(auxiliary)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async deleteAuxiliary(id: string): Promise<void> {
    const { error } = await supabase
      .from('auxiliaries')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },

  // Format Materials
  async getFormatMaterials(): Promise<FormatMaterial[]> {
    console.log('--- [DEBUG] MasterDataService.getFormatMaterials START ---');
    const { data, error } = await supabase
      .from('format_materials')
      .select('*');
    
    if (error) {
      console.error('--- [DEBUG] MasterDataService.getFormatMaterials ERROR ---', error);
      throw error;
    }
    console.log('--- [DEBUG] MasterDataService.getFormatMaterials SUCCESS ---', data?.length || 0, 'records');
    return data || [];
  },

  // Bulk Operations (Preparation for Imports)
  async bulkUpsertWorkers(workers: Omit<Worker, 'id' | 'created_at'>[]): Promise<void> {
    console.log('--- [DEBUG] MasterDataService.bulkUpsertWorkers START ---', workers.length);
    const { error } = await supabase
      .from('workers')
      .upsert(workers, { onConflict: 'employee_code' });
    if (error) throw error;
  },

  async bulkUpsertLines(lines: Omit<Line, 'id' | 'created_at'>[]): Promise<void> {
    console.log('--- [DEBUG] MasterDataService.bulkUpsertLines START ---', lines.length);
    const { error } = await supabase
      .from('lines')
      .upsert(lines, { onConflict: 'code' });
    if (error) throw error;
  },

  async bulkUpsertFormats(formats: Omit<Format, 'id' | 'created_at'>[]): Promise<void> {
    console.log('--- [DEBUG] MasterDataService.bulkUpsertFormats START ---', formats.length);
    const { error } = await supabase
      .from('formats')
      .upsert(formats, { onConflict: 'code' });
    if (error) throw error;
  },

  async bulkUpsertAuxiliaries(auxiliaries: Omit<Auxiliary, 'id' | 'created_at'>[]): Promise<void> {
    console.log('--- [DEBUG] MasterDataService.bulkUpsertAuxiliaries START ---', auxiliaries.length);
    const { error } = await supabase
      .from('auxiliaries')
      .upsert(auxiliaries, { onConflict: 'code' });
    if (error) throw error;
  },

  async bulkUpsertIncidentCauses(causes: Omit<IncidentCause, 'id' | 'created_at'>[]): Promise<void> {
    console.log('--- [DEBUG] MasterDataService.bulkUpsertIncidentCauses START ---', causes.length);
    const { error } = await supabase
      .from('incident_causes')
      .upsert(causes); // No unique code here usually, but we can add one if needed or just use ID if provided
    if (error) throw error;
  },

  // Incident Causes
  async getIncidentCauses(type?: 'espera' | 'averia'): Promise<IncidentCause[]> {
    console.log('--- [DEBUG] MasterDataService.getIncidentCauses START ---', { type });
    let query = supabase
      .from('incident_causes')
      .select('*')
      .eq('is_active', true);
    
    if (type) {
      query = query.eq('incident_type', type);
    }

    const { data, error } = await query.order('category', { ascending: true }).order('cause', { ascending: true });
    
    if (error) {
      console.error('--- [DEBUG] MasterDataService.getIncidentCauses ERROR ---', error);
      throw error;
    }
    console.log('--- [DEBUG] MasterDataService.getIncidentCauses SUCCESS ---', data?.length || 0, 'records');
    return data || [];
  },

  async createIncidentCause(cause: Omit<IncidentCause, 'id' | 'created_at'>): Promise<IncidentCause> {
    const { data, error } = await supabase
      .from('incident_causes')
      .insert([cause])
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async updateIncidentCause(id: string, cause: Partial<IncidentCause>): Promise<IncidentCause> {
    const { data, error } = await supabase
      .from('incident_causes')
      .update(cause)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async deleteIncidentCause(id: string): Promise<void> {
    const { error } = await supabase
      .from('incident_causes')
      .delete()
      .eq('id', id);
    if (error) throw error;
  }
};
