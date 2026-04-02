import { supabase } from '@/src/lib/supabase';
import { FormatMaterial } from '@/src/types';

export const FormatMaterialsService = {
  async getMaterialsByFormat(formatCode: string): Promise<FormatMaterial[]> {
    const { data, error } = await supabase
      .from('format_materials')
      .select('*')
      .eq('format_code', formatCode)
      .order('material_name', { ascending: true });
    
    if (error) {
      console.error('Error fetching format materials:', error);
      throw error;
    }
    return data || [];
  },

  async createFormatMaterial(material: Omit<FormatMaterial, 'id' | 'created_at'>): Promise<FormatMaterial> {
    const { data, error } = await supabase
      .from('format_materials')
      .insert([material])
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async updateFormatMaterial(id: string, material: Partial<FormatMaterial>): Promise<FormatMaterial> {
    const { data, error } = await supabase
      .from('format_materials')
      .update(material)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async deleteFormatMaterial(id: string): Promise<void> {
    const { error } = await supabase
      .from('format_materials')
      .delete()
      .eq('id', id);
    if (error) throw error;
  },

  async bulkUpsertFormatMaterials(materials: Omit<FormatMaterial, 'id' | 'created_at'>[]): Promise<void> {
    console.log('--- [DEBUG] FormatMaterialsService.bulkUpsertFormatMaterials START ---', materials.length);
    const { error } = await supabase
      .from('format_materials')
      .upsert(materials);
    if (error) throw error;
  }
};
