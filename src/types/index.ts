export type AccessLevel = 'production' | 'top5' | 'top15' | 'top60' | 'financial' | 'master';

export interface LevelConfig {
  id: AccessLevel;
  name: string;
  rank: number;
  color: string;
  icon: string;
  pin_code: string; // From Supabase
  is_active: boolean;
  description: string;
}

export interface AppSettings {
  app_name: string;
  company_name: string;
  help_enabled: boolean;
  multi_level_access: boolean;
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  access_level: AccessLevel;
}

export interface Worker {
  id: string;
  employee_code: string;
  full_name: string;
  job_title: string;
  hourly_cost: number;
  is_active: boolean;
  created_at?: string;
}

export interface Line {
  id: string;
  code: string;
  name: string;
  process_type: string;
  area: string;
  is_active: boolean;
  created_at?: string;
}

export interface Format {
  id: string;
  code: string;
  name: string;
  family: string;
  unit_weight: number;
  is_active: boolean;
  created_at?: string;
}

export interface FormatMaterial {
  id: string;
  format_code: string;
  material_name: string;
  quantity: number;
  unit: string;
  reference: string;
  created_at?: string;
}

export interface Shift {
  id: string;
  shift_date: string;
  shift_name: string;
  process_stage: string;
  line_id: string;
  status: 'active' | 'completed' | 'cancelled' | 'closed';
  started_at?: string;
  ended_at?: string;
  created_at?: string;
  // Joined data
  line?: Line;
}

export interface Lot {
  id: string;
  lot_number: string;
  product_name: string;
  is_active: boolean;
  created_at?: string;
}

export interface ShiftLog {
  id: string;
  shift_id: string;
  process_stage: string;
  line_id: string;
  lot_id?: string;
  format_id?: string;
  event_type: string;
  event_time: string;
  notes?: string;
  created_at?: string;
  // Joined data
  lot?: Lot;
  format?: Format;
}

export interface WorkerAssignment {
  id: string;
  shift_id: string;
  worker_id: string;
  process_stage: string;
  line_id: string;
  assigned_at: string;
  unassigned_at?: string;
  // Joined data
  worker?: Worker;
}

export interface Incident {
  id: string;
  shift_id: string;
  line_id: string;
  format_id?: string;
  lot_id?: string;
  incident_type: 'espera' | 'averia';
  cause_category?: string;
  cause?: string;
  started_at: string;
  ended_at?: string;
  status: 'open' | 'closed';
  notes?: string;
  created_at?: string;
  // Joined data
  format?: Format;
  lot?: Lot;
}

export interface IncidentCause {
  id: string;
  incident_type: 'espera' | 'averia';
  category: string;
  cause: string;
  is_active: boolean;
  created_at?: string;
}

export interface Auxiliary {
  id: string;
  code: string;
  name: string;
  unit_of_measure: string;
  unit_cost: number;
  is_active: boolean;
  created_at?: string;
}

export interface ScreenHelp {
  screen_code: string;
  help_title: string;
  help_body: string;
}

export interface ActionPlan {
  id: string;
  action_number?: string;
  problem?: string;
  action_text?: string;
  responsible?: string;
  support_person?: string;
  open_date?: string;
  due_date?: string;
  close_date?: string;
  status: 'open' | 'in_progress' | 'closed';
  comments?: string;
  created_at?: string;
  // Keep these as optional for now to avoid breaking other parts if they are used, 
  // but we will focus on the ones above.
  incident_id?: string;
  priority?: 'low' | 'medium' | 'high' | 'critical';
  title?: string;
  description?: string;
  assigned_to?: string;
  closed_at?: string;
  updated_at?: string;
  incident?: any;
}

export interface ShiftActivity {
  id: string;
  shift_id: string;
  line_id: string;
  format_id: string;
  lot_id: string;
  started_at: string;
  ended_at?: string;
  status: 'open' | 'closed';
  produced_units?: number;
  produced_kg?: number;
  notes?: string;
  created_at?: string;
  // Joined data
  format?: Format;
  lot?: Lot;
}

// Default static config for UI elements that don't change often
export const UI_CONFIG: Record<AccessLevel, { color: string; icon: string }> = {
  production: { color: 'bg-blue-600 hover:bg-blue-700', icon: 'Factory' },
  top5: { color: 'bg-emerald-600 hover:bg-emerald-700', icon: 'TrendingUp' },
  top15: { color: 'bg-amber-600 hover:bg-amber-700', icon: 'BarChart3' },
  top60: { color: 'bg-orange-600 hover:bg-orange-700', icon: 'Clock' },
  financial: { color: 'bg-indigo-600 hover:bg-indigo-700', icon: 'DollarSign' },
  master: { color: 'bg-slate-700 hover:bg-slate-800', icon: 'Settings' },
};
