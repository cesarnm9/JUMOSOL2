import { supabase } from '@/src/lib/supabase';
import { Shift, WorkerAssignment, Worker, Line, ShiftLog, Incident, ActionPlan, ShiftActivity } from '@/src/types';

export const ProductionService = {
  // Shifts
  async getShifts(): Promise<Shift[]> {
    console.log('--- [DEBUG] ProductionService.getShifts START ---');
    const { data, error } = await supabase
      .from('shifts')
      .select(`
        *,
        line:lines(*)
      `)
      .order('shift_date', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      console.error('--- [DEBUG] ProductionService.getShifts ERROR ---', error);
      throw error;
    }
    console.log('--- [DEBUG] ProductionService.getShifts SUCCESS ---', data?.length || 0, 'records');
    return data || [];
  },

  async createShift(shift: Omit<Shift, 'id' | 'status' | 'created_at'>): Promise<Shift> {
    console.log('--- [DEBUG] ProductionService.createShift START ---', shift);
    const { data, error } = await supabase
      .from('shifts')
      .insert([{
        ...shift,
        status: 'active'
      }])
      .select(`
        *,
        line:lines(*)
      `)
      .single();

    if (error) {
      console.error('--- [DEBUG] ProductionService.createShift ERROR ---', error);
      throw error;
    }
    console.log('--- [DEBUG] ProductionService.createShift SUCCESS ---', data);
    return data;
  },

  // Worker Assignments
  async getWorkerAssignments(shiftId: string): Promise<WorkerAssignment[]> {
    console.log('--- [DEBUG] ProductionService.getWorkerAssignments START ---', { shiftId });
    const { data, error } = await supabase
      .from('worker_assignments')
      .select(`
        *,
        worker:workers(*)
      `)
      .eq('shift_id', shiftId)
      .is('unassigned_at', null)
      .order('assigned_at', { ascending: true });

    if (error) {
      console.error('--- [DEBUG] ProductionService.getWorkerAssignments ERROR ---', error);
      throw error;
    }
    console.log('--- [DEBUG] ProductionService.getWorkerAssignments SUCCESS ---', data?.length || 0, 'records');
    return data || [];
  },

  async assignWorkerToShift(shiftId: string, workerId: string, processStage: string, lineId: string): Promise<WorkerAssignment> {
    console.log('--- [DEBUG] ProductionService.assignWorkerToShift START ---', { shiftId, workerId, processStage, lineId });
    const { data, error } = await supabase
      .from('worker_assignments')
      .insert([{
        shift_id: shiftId,
        worker_id: workerId,
        process_stage: processStage,
        line_id: lineId,
        assigned_at: new Date().toISOString()
      }])
      .select(`
        *,
        worker:workers(*)
      `)
      .single();

    if (error) {
      console.error('--- [DEBUG] ProductionService.assignWorkerToShift ERROR ---', error);
      throw error;
    }
    console.log('--- [DEBUG] ProductionService.assignWorkerToShift SUCCESS ---', data);
    return data;
  },

  async removeWorkerAssignment(assignmentId: string): Promise<void> {
    console.log('--- [DEBUG] ProductionService.removeWorkerAssignment START ---', { assignmentId });
    const { error } = await supabase
      .from('worker_assignments')
      .update({ unassigned_at: new Date().toISOString() })
      .eq('id', assignmentId);

    if (error) {
      console.error('--- [DEBUG] ProductionService.removeWorkerAssignment ERROR ---', error);
      throw error;
    }
    console.log('--- [DEBUG] ProductionService.removeWorkerAssignment SUCCESS ---');
  },

  async getAllWorkerAssignments(): Promise<WorkerAssignment[]> {
    console.log('--- [DEBUG] ProductionService.getAllWorkerAssignments START ---');
    const { data, error } = await supabase
      .from('worker_assignments')
      .select(`
        *,
        worker:workers(*)
      `)
      .order('assigned_at', { ascending: false });

    if (error) {
      console.error('--- [DEBUG] ProductionService.getAllWorkerAssignments ERROR ---', error);
      throw error;
    }
    console.log('--- [DEBUG] ProductionService.getAllWorkerAssignments SUCCESS ---', data?.length || 0, 'records');
    return data || [];
  },

  // Shift Logs
  async getShiftLogs(shiftId: string): Promise<ShiftLog[]> {
    console.log('--- [DEBUG] ProductionService.getShiftLogs START ---', { shiftId });
    const { data, error } = await supabase
      .from('shift_log')
      .select(`
        *,
        lot:lots(*),
        format:formats(*)
      `)
      .eq('shift_id', shiftId)
      .order('event_time', { ascending: false });

    if (error) {
      console.error('--- [DEBUG] ProductionService.getShiftLogs ERROR ---', error);
      throw error;
    }
    console.log('--- [DEBUG] ProductionService.getShiftLogs SUCCESS ---', data?.length || 0, 'records');
    return data || [];
  },

  async createShiftLog(log: Omit<ShiftLog, 'id' | 'created_at'>): Promise<ShiftLog> {
    console.log('--- [DEBUG] ProductionService.createShiftLog START ---', log);
    const { data, error } = await supabase
      .from('shift_log')
      .insert([log])
      .select(`
        *,
        lot:lots(*),
        format:formats(*)
      `)
      .single();

    if (error) {
      console.error('--- [DEBUG] ProductionService.createShiftLog ERROR ---', error);
      throw error;
    }
    console.log('--- [DEBUG] ProductionService.createShiftLog SUCCESS ---', data);
    return data;
  },

  // Incidents
  async getTurnIncidents(shiftId: string): Promise<Incident[]> {
    console.log('--- [DEBUG] ProductionService.getTurnIncidents START ---', { shiftId });
    const { data, error } = await supabase
      .from('incidents')
      .select(`
        *,
        format:formats(*),
        lot:lots(*)
      `)
      .eq('shift_id', shiftId)
      .order('started_at', { ascending: false });

    if (error) {
      console.error('--- [DEBUG] ProductionService.getTurnIncidents ERROR ---', error);
      throw error;
    }
    console.log('--- [DEBUG] ProductionService.getTurnIncidents SUCCESS ---', data?.length || 0, 'records');
    return data || [];
  },

  async openIncident(incident: Omit<Incident, 'id' | 'created_at'>): Promise<Incident> {
    console.log('--- [DEBUG] ProductionService.openIncident START ---', incident);
    const { data, error } = await supabase
      .from('incidents')
      .insert([incident])
      .select(`
        *,
        format:formats(*),
        lot:lots(*)
      `)
      .single();

    if (error) {
      console.error('--- [DEBUG] ProductionService.openIncident ERROR ---', error);
      throw error;
    }
    console.log('--- [DEBUG] ProductionService.openIncident SUCCESS ---', data);
    return data;
  },

  async closeIncident(shiftId: string, incidentType: 'espera' | 'averia'): Promise<void> {
    console.log('--- [DEBUG] ProductionService.closeIncident START ---', { shiftId, incidentType });
    
    // Find the last open incident of this type for this shift
    const { data: openIncidents, error: findError } = await supabase
      .from('incidents')
      .select('id')
      .eq('shift_id', shiftId)
      .eq('incident_type', incidentType)
      .eq('status', 'open')
      .order('started_at', { ascending: false })
      .limit(1);

    if (findError) {
      console.error('--- [DEBUG] ProductionService.closeIncident (find) ERROR ---', findError);
      throw findError;
    }

    if (!openIncidents || openIncidents.length === 0) {
      console.warn('--- [DEBUG] ProductionService.closeIncident: No open incident found to close ---');
      return;
    }

    const incidentId = openIncidents[0].id;
    console.log('--- [DEBUG] ProductionService.closeIncident: Closing incident ID:', incidentId);

    const { error: updateError } = await supabase
      .from('incidents')
      .update({
        ended_at: new Date().toISOString(),
        status: 'closed'
      })
      .eq('id', incidentId);

    if (updateError) {
      console.error('--- [DEBUG] ProductionService.closeIncident (update) ERROR ---', updateError);
      throw updateError;
    }
    console.log('--- [DEBUG] ProductionService.closeIncident SUCCESS ---');
  },

  async closeIncidentById(incidentId: string): Promise<void> {
    console.log('--- [DEBUG] ProductionService.closeIncidentById START ---', { incidentId });
    const { error } = await supabase
      .from('incidents')
      .update({
        ended_at: new Date().toISOString(),
        status: 'closed'
      })
      .eq('id', incidentId);

    if (error) {
      console.error('--- [DEBUG] ProductionService.closeIncidentById ERROR ---', error);
      throw error;
    }
    console.log('--- [DEBUG] ProductionService.closeIncidentById SUCCESS ---');
  },

  async updateShift(shiftId: string, updates: Partial<Shift>): Promise<Shift> {
    console.log('--- [DEBUG] ProductionService.updateShift START ---', { shiftId, updates });
    const { data, error } = await supabase
      .from('shifts')
      .update(updates)
      .eq('id', shiftId)
      .select(`
        *,
        line:lines(*)
      `)
      .single();

    if (error) {
      console.error('--- [DEBUG] ProductionService.updateShift ERROR ---', error);
      throw error;
    }
    console.log('--- [DEBUG] ProductionService.updateShift SUCCESS ---', data);
    return data;
  },

  async getActiveShiftsData(): Promise<{ activeShifts: Shift[], logs: ShiftLog[], incidents: Incident[], activities: ShiftActivity[], assignments: WorkerAssignment[] }> {
    console.log('--- [DEBUG] ProductionService.getActiveShiftsData START ---');
    
    try {
      // 1. Get active shifts
      const { data: activeShifts, error: shiftsError } = await supabase
        .from('shifts')
        .select('*, line:lines(*)')
        .eq('status', 'active');

      if (shiftsError) {
        console.error('--- [DEBUG] ProductionService.getActiveShiftsData (shifts) ERROR ---', shiftsError);
        throw shiftsError;
      }

      if (!activeShifts || activeShifts.length === 0) {
        console.log('--- [DEBUG] ProductionService.getActiveShiftsData: No active shifts found ---');
        return { activeShifts: [], logs: [], incidents: [], activities: [], assignments: [] };
      }

      const shiftIds = activeShifts.map(s => s.id);

      // 2. Get logs for these shifts
      const { data: logs, error: logsError } = await supabase
        .from('shift_log')
        .select('*, lot:lots(*), format:formats(*)')
        .in('shift_id', shiftIds)
        .order('event_time', { ascending: false });

      if (logsError) {
        console.error('--- [DEBUG] ProductionService.getActiveShiftsData (logs) ERROR ---', logsError);
        throw logsError;
      }

      // 3. Get incidents for these shifts
      const { data: incidents, error: incidentsError } = await supabase
        .from('incidents')
        .select('*, format:formats(*), lot:lots(*)')
        .in('shift_id', shiftIds)
        .order('started_at', { ascending: false });

      if (incidentsError) {
        console.error('--- [DEBUG] ProductionService.getActiveShiftsData (incidents) ERROR ---', incidentsError);
        throw incidentsError;
      }

      // 4. Get activities for these shifts
      const { data: activities, error: activitiesError } = await supabase
        .from('shift_activities')
        .select('*, format:formats(*), lot:lots(*)')
        .in('shift_id', shiftIds)
        .order('started_at', { ascending: false });

      if (activitiesError) {
        console.warn('--- [DEBUG] ProductionService.getActiveShiftsData (activities) ERROR (might not exist yet) ---', activitiesError);
      }

      // 5. Get worker assignments for these shifts
      const { data: assignments, error: assignmentsError } = await supabase
        .from('worker_assignments')
        .select('*, worker:workers(*)')
        .in('shift_id', shiftIds);

      if (assignmentsError) {
        console.error('--- [DEBUG] ProductionService.getActiveShiftsData (assignments) ERROR ---', assignmentsError);
        throw assignmentsError;
      }

      console.log('--- [DEBUG] ProductionService.getActiveShiftsData SUCCESS ---', {
        shifts: activeShifts.length,
        logs: logs.length,
        incidents: incidents.length,
        activities: activities?.length || 0,
        assignments: assignments.length
      });

      return { activeShifts, logs, incidents, activities: activities || [], assignments: assignments || [] };
    } catch (err) {
      console.error('--- [DEBUG] ProductionService.getActiveShiftsData UNEXPECTED ERROR ---', err);
      throw err;
    }
  },

  async getAllShiftActivities(): Promise<ShiftActivity[]> {
    console.log('--- [DEBUG] ProductionService.getAllShiftActivities START ---');
    const { data, error } = await supabase
      .from('shift_activities')
      .select(`
        *,
        format:formats(*),
        lot:lots(*)
      `)
      .order('started_at', { ascending: false });

    if (error) {
      console.error('--- [DEBUG] ProductionService.getAllShiftActivities ERROR ---', error);
      throw error;
    }
    console.log('--- [DEBUG] ProductionService.getAllShiftActivities SUCCESS ---', data?.length || 0, 'records');
    return data || [];
  },

  // Shift Activities
  async getShiftActivities(shiftId: string): Promise<ShiftActivity[]> {
    console.log('--- [DEBUG] ProductionService.getShiftActivities START ---', { shiftId });
    const { data, error } = await supabase
      .from('shift_activities')
      .select(`
        *,
        format:formats(*),
        lot:lots(*)
      `)
      .eq('shift_id', shiftId)
      .order('started_at', { ascending: false });

    if (error) {
      console.error('--- [DEBUG] ProductionService.getShiftActivities ERROR ---', error);
      throw error;
    }
    return data || [];
  },

  async startShiftActivity(activity: Omit<ShiftActivity, 'id' | 'status' | 'created_at'>): Promise<ShiftActivity> {
    console.log('--- [DEBUG] ProductionService.startShiftActivity START ---', activity);
    const { data, error } = await supabase
      .from('shift_activities')
      .insert([{
        ...activity,
        status: 'open'
      }])
      .select(`
        *,
        format:formats(*),
        lot:lots(*)
      `)
      .single();

    if (error) {
      console.error('--- [DEBUG] ProductionService.startShiftActivity ERROR ---', error);
      throw error;
    }
    console.log('--- [DEBUG] ProductionService.startShiftActivity SUCCESS ---', data);
    return data;
  },

  async endShiftActivity(activityId: string, data: { ended_at: string, produced_units: number, produced_kg?: number | null, notes?: string }): Promise<ShiftActivity> {
    console.log('--- [DEBUG] ProductionService.endShiftActivity START ---', { activityId, data });
    const { data: updatedData, error } = await supabase
      .from('shift_activities')
      .update({
        ...data,
        status: 'closed'
      })
      .eq('id', activityId)
      .select(`
        *,
        format:formats(*),
        lot:lots(*)
      `)
      .single();

    if (error) {
      console.error('--- [DEBUG] ProductionService.endShiftActivity ERROR ---', error);
      throw error;
    }
    console.log('--- [DEBUG] ProductionService.endShiftActivity SUCCESS ---', updatedData);
    return updatedData;
  },

  async getOpenIncidents(): Promise<Incident[]> {
    console.log('--- [DEBUG] ProductionService.getOpenIncidents START ---');
    const { data, error } = await supabase
      .from('incidents')
      .select('*, format:formats(*), lot:lots(*), shift:shifts(*, line:lines(*))')
      .eq('status', 'open')
      .order('started_at', { ascending: false });

    if (error) {
      console.error('--- [DEBUG] ProductionService.getOpenIncidents ERROR ---', error);
      throw error;
    }
    console.log('--- [DEBUG] ProductionService.getOpenIncidents SUCCESS ---', data?.length || 0, 'records');
    return data || [];
  },

  async getRecentIncidents(): Promise<Incident[]> {
    console.log('--- [DEBUG] ProductionService.getRecentIncidents START ---');
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { data, error } = await supabase
      .from('incidents')
      .select('*, shift:shifts(*, line:lines(*))')
      .gt('started_at', twentyFourHoursAgo)
      .order('started_at', { ascending: false });

    if (error) {
      console.error('--- [DEBUG] ProductionService.getRecentIncidents ERROR ---', error);
      throw error;
    }
    console.log('--- [DEBUG] ProductionService.getRecentIncidents SUCCESS ---', data?.length || 0, 'records');
    return data || [];
  },

  // Action Plans
  async getActionPlans(): Promise<ActionPlan[]> {
    console.log('--- [DEBUG] loading action_plans ---');
    console.log('--- [DEBUG] Query: supabase.from("action_plans").select("id, action_number, problem, action_text, responsible, support_person, open_date, due_date, close_date, status, comments, created_at").order("created_at", { ascending: false })');
    
    const { data, error } = await supabase
      .from('action_plans')
      .select('id, action_number, problem, action_text, responsible, support_person, open_date, due_date, close_date, status, comments, created_at')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('--- [DEBUG] error loading action_plans ---', error);
      console.error('--- [DEBUG] Error message:', error.message);
      throw error;
    }
    
    console.log('--- [DEBUG] action_plans received ---');
    console.log('--- [DEBUG] Rows received:', data?.length || 0);
    if (data && data.length > 0) {
      console.log('--- [DEBUG] First row received:', data[0]);
    }
    
    return data || [];
  },

  async createActionPlan(action: any): Promise<ActionPlan> {
    console.log('--- [DEBUG] ProductionService.createActionPlan START ---', action);
    
    // Map fields from UI to database schema
    const payload: any = {
      action_text: action.action_text || action.title,
      responsible: action.responsible || action.assigned_to,
      status: 'open',
      open_date: new Date().toISOString().split('T')[0]
    };

    // Add problem if it exists
    if (action.problem || action.description) {
      payload.problem = action.problem || action.description;
    }

    // Add due_date if it exists
    if (action.due_date) {
      payload.due_date = action.due_date;
    }

    // Attempt to insert with full payload (including priority and incident_id)
    // If it fails because of missing columns, we'll retry without them.
    const fullPayload = { ...payload };
    if (action.priority) fullPayload.priority = action.priority;
    if (action.incident_id && action.incident_id !== '') fullPayload.incident_id = action.incident_id;

    console.log('--- [DEBUG] Intentando insert con payload completo:', fullPayload);
    
    try {
      const { data, error } = await supabase
        .from('action_plans')
        .insert([fullPayload])
        .select('*')
        .single();

      if (error) {
        // Check if error is due to missing column
        if (error.message.includes('column') && (error.message.includes('priority') || error.message.includes('incident_id'))) {
          console.warn('--- [DEBUG] Error de columna faltante, reintentando con payload básico ---', error.message);
          const { data: retryData, error: retryError } = await supabase
            .from('action_plans')
            .insert([payload])
            .select('*')
            .single();

          if (retryError) throw retryError;
          return retryData;
        }
        throw error;
      }
      console.log('--- [DEBUG] ProductionService.createActionPlan SUCCESS ---', data);
      return data;
    } catch (err: any) {
      console.error('--- [DEBUG] ProductionService.createActionPlan ERROR ---', err);
      throw err;
    }
  },

  async updateActionPlanStatus(actionId: string, status: 'open' | 'in_progress' | 'closed'): Promise<ActionPlan> {
    console.log('--- [DEBUG] ProductionService.updateActionPlanStatus START ---', { actionId, status });
    const updates: any = { status };
    
    if (status === 'closed') {
      const now = new Date().toISOString().split('T')[0];
      updates.close_date = now;
      // We also try to update closed_at if it exists, but we won't fail if it doesn't
      updates.closed_at = new Date().toISOString();
    } else {
      updates.close_date = null;
      updates.closed_at = null;
    }

    try {
      const { data, error } = await supabase
        .from('action_plans')
        .update(updates)
        .eq('id', actionId)
        .select('*')
        .single();

      if (error) {
        // If error is due to closed_at column, retry without it
        if (error.message.includes('column') && error.message.includes('closed_at')) {
          console.warn('--- [DEBUG] Columna closed_at no existe, reintentando sin ella ---');
          delete updates.closed_at;
          const { data: retryData, error: retryError } = await supabase
            .from('action_plans')
            .update(updates)
            .eq('id', actionId)
            .select('*')
            .single();
          if (retryError) throw retryError;
          return retryData;
        }
        throw error;
      }
      console.log('--- [DEBUG] ProductionService.updateActionPlanStatus SUCCESS ---', data);
      return data;
    } catch (err: any) {
      console.error('--- [DEBUG] ProductionService.updateActionPlanStatus ERROR ---', err);
      throw err;
    }
  },

  async getAllIncidents(): Promise<Incident[]> {
    console.log('--- [DEBUG] ProductionService.getAllIncidents START ---');
    const { data, error } = await supabase
      .from('incidents')
      .select('*, format:formats(*), lot:lots(*), shift:shifts(*, line:lines(*))')
      .order('started_at', { ascending: false });

    if (error) {
      console.error('--- [DEBUG] ProductionService.getAllIncidents ERROR ---', error);
      throw error;
    }
    return data || [];
  },

  async getAllShiftLogs(): Promise<ShiftLog[]> {
    console.log('--- [DEBUG] ProductionService.getAllShiftLogs START ---');
    const { data, error } = await supabase
      .from('shift_log')
      .select('*, lot:lots(*), format:formats(*)')
      .order('event_time', { ascending: false });

    if (error) {
      console.error('--- [DEBUG] ProductionService.getAllShiftLogs ERROR ---', error);
      throw error;
    }
    return data || [];
  }
};
