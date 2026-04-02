import { supabase } from '../lib/supabase';
import { AppSettings, LevelConfig, ScreenHelp, UI_CONFIG, AccessLevel } from '../types';

export class DataService {
  /**
   * Fetches application settings from Supabase.
   * Expects a table 'app_settings' with 'setting_key' and 'setting_value'.
   */
  static async getAppSettings(): Promise<{ settings: AppSettings; source: 'supabase' | 'fallback' }> {
    console.log('--- [DEBUG] Intentando conectar con Supabase (app_settings) ---');
    try {
      const { data, error } = await supabase
        .from('app_settings')
        .select('setting_key, setting_value');

      if (error) {
        console.error('[DEBUG] Error en Supabase (app_settings):', error.message);
        throw error;
      }

      if (!data || data.length === 0) {
        console.warn('[DEBUG] Supabase: No se encontraron registros en app_settings.');
        throw new Error('No data found in app_settings');
      }

      console.log('[DEBUG] Supabase: app_settings recuperados con éxito:', data);
      
      const settingsMap: Record<string, string> = {};
      data.forEach(item => {
        settingsMap[item.setting_key] = item.setting_value;
      });

      return {
        settings: {
          app_name: settingsMap['app_name'] || 'Jumosol Production App',
          company_name: settingsMap['company_name'] || 'Jumosol',
          help_enabled: settingsMap['help_enabled'] === 'true',
          multi_level_access: settingsMap['multi_level_access'] === 'true',
        },
        source: 'supabase'
      };
    } catch (error) {
      console.warn('[DEBUG] Entrando en fallback local para app_settings.');
      return {
        settings: {
          app_name: 'Jumosol Production App',
          company_name: 'Jumosol',
          help_enabled: true,
          multi_level_access: true,
        },
        source: 'fallback'
      };
    }
  }

  /**
   * Fetches access levels from Supabase.
   */
  static async getAccessLevels(): Promise<LevelConfig[]> {
    console.log('--- [DEBUG] Intentando conectar con Supabase (access_levels) ---');
    try {
      const { data, error } = await supabase
        .from('access_levels')
        .select('*')
        .eq('is_active', true)
        .order('level_number', { ascending: true });

      if (error) {
        console.error('[DEBUG] Error en Supabase (access_levels):', error.message);
        throw error;
      }

      console.log('[DEBUG] Supabase: access_levels recuperados con éxito:', data);

      return data.map((item: any) => ({
        id: item.code as AccessLevel,
        name: item.name,
        rank: item.level_number,
        pin_code: item.pin_code,
        is_active: item.is_active,
        description: item.description,
        color: UI_CONFIG[item.code as AccessLevel]?.color || 'bg-slate-600',
        icon: UI_CONFIG[item.code as AccessLevel]?.icon || 'Info',
      }));
    } catch (error) {
      console.error('[DEBUG] Error fetching access levels, returning empty array:', error);
      return [];
    }
  }

  /**
   * Fetches help content for a specific screen.
   * Expects a table 'screen_help' with 'screen_code', 'help_title', 'help_body'.
   */
  static async getScreenHelp(screenCode: string): Promise<{ help: ScreenHelp; source: 'supabase' | 'fallback' }> {
    console.log(`--- [DEBUG] Intentando conectar con Supabase (screen_help para ${screenCode}) ---`);
    try {
      const { data, error } = await supabase
        .from('screen_help')
        .select('screen_code, help_title, help_body')
        .eq('screen_code', screenCode)
        .single();

      if (error) {
        console.error(`[DEBUG] Error en Supabase (screen_help para ${screenCode}):`, error.message);
        throw error;
      }

      console.log(`[DEBUG] Supabase: screen_help para ${screenCode} recuperado con éxito:`, data);

      return {
        help: {
          screen_code: data.screen_code,
          help_title: data.help_title,
          help_body: data.help_body
        },
        source: 'supabase'
      };
    } catch (error) {
      console.warn(`[DEBUG] Entrando en fallback local para screen_help (${screenCode}).`);
      return {
        help: {
          screen_code: screenCode,
          help_title: screenCode === 'home' ? 'Ayuda de Inicio' : 'Ayuda no disponible',
          help_body: screenCode === 'home' 
            ? 'Bienvenido al sistema de control de producción Jumosol. Seleccione un nivel para comenzar.' 
            : 'No se ha encontrado contenido de ayuda para esta sección.'
        },
        source: 'fallback'
      };
    }
  }
}
