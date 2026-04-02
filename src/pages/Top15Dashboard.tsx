import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'motion/react';
import { 
  TrendingUp, 
  Clock, 
  AlertTriangle, 
  CheckCircle2, 
  Play, 
  Pause, 
  Power, 
  Loader2, 
  AlertCircle,
  ChevronRight,
  Factory,
  Layers,
  History,
  BarChart3,
  ClipboardList,
  ArrowUpRight,
  Timer,
  Activity,
  Plus,
  Search,
  Filter,
  ArrowLeft,
  Calendar as CalendarIcon,
  User as UserIcon,
  Users,
  MoreVertical,
  Package,
  Scale
} from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { Shift, ShiftLog, Incident, Line, LevelConfig, ActionPlan, Worker, ShiftActivity, FormatMaterial, Auxiliary, WorkerAssignment } from '@/src/types';
import { ProductionService } from '@/src/services/productionService';
import { MasterDataService } from '@/src/services/masterDataService';
import { CostService } from '@/src/services/costService';
import { DollarSign } from 'lucide-react';

interface Top15DashboardProps {
  level: LevelConfig;
  onShiftSelect?: (shiftId: string) => void;
}

export default function Top15Dashboard({ level, onShiftSelect }: Top15DashboardProps) {
  const [activeShifts, setActiveShifts] = useState<Shift[]>([]);
  const [logs, setLogs] = useState<ShiftLog[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [activities, setActivities] = useState<ShiftActivity[]>([]);
  const [assignments, setAssignments] = useState<WorkerAssignment[]>([]);
  const [actionPlans, setActionPlans] = useState<ActionPlan[]>([]);
  const [allOpenIncidents, setAllOpenIncidents] = useState<Incident[]>([]);
  const [recentIncidents, setRecentIncidents] = useState<Incident[]>([]);
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [formatMaterials, setFormatMaterials] = useState<FormatMaterial[]>([]);
  const [auxiliaries, setAuxiliaries] = useState<Auxiliary[]>([]);
  const [view, setView] = useState<'dashboard' | 'action_plans'>('dashboard');
  
  // Individual loading/error states for decoupled loading
  const [loadingSummary, setLoadingSummary] = useState(true);
  const [errorSummary, setErrorSummary] = useState<string | null>(null);
  
  const [loadingIncidents, setLoadingIncidents] = useState(true);
  const [errorIncidents, setErrorIncidents] = useState<string | null>(null);
  
  const [loadingRankings, setLoadingRankings] = useState(true);
  const [errorRankings, setErrorRankings] = useState<string | null>(null);
  
  const [loadingActionPlans, setLoadingActionPlans] = useState(true);
  const [errorActionPlans, setErrorActionPlans] = useState<string | null>(null);

  const fetchData = async () => {
    console.log('--- [DEBUG] Top15Dashboard.fetchData START (Decoupled) ---');
    
    // 1. Fetch Summary Data
    const fetchSummary = async () => {
      try {
        setLoadingSummary(true);
        const [shifts, logs, incidents, activities, assignments] = await Promise.all([
          ProductionService.getShifts(),
          ProductionService.getAllShiftLogs(),
          ProductionService.getAllIncidents(),
          ProductionService.getAllShiftActivities(),
          ProductionService.getAllWorkerAssignments()
        ]);
        
        const today = new Date().toISOString().split('T')[0];
        const todayShifts = shifts.filter(s => s.shift_date === today);
        const shiftIds = todayShifts.map(s => s.id);
        
        setActiveShifts(todayShifts);
        setLogs(logs.filter(l => shiftIds.includes(l.shift_id)));
        setIncidents(incidents.filter(i => shiftIds.includes(i.shift_id)));
        setActivities(activities.filter(a => shiftIds.includes(a.shift_id)));
        setAssignments(assignments.filter(a => shiftIds.includes(a.shift_id)));
        
        console.log('--- [DEBUG] Top15Dashboard: Resumen cargado ---', {
          totalShifts: shifts.length,
          todayShifts: todayShifts.length,
          openShifts: todayShifts.filter(s => s.status === 'active').length,
          closedShifts: todayShifts.filter(s => s.status !== 'active').length
        });
        
        setErrorSummary(null);
      } catch (err) {
        console.error('--- [DEBUG] Top15Dashboard: Error loading summary ---', err);
        setErrorSummary('Error al cargar resumen');
      } finally {
        setLoadingSummary(false);
      }
    };

    // 2. Fetch Open Incidents
    const fetchIncidents = async () => {
      try {
        setLoadingIncidents(true);
        const data = await ProductionService.getOpenIncidents();
        setAllOpenIncidents(data);
        setErrorIncidents(null);
      } catch (err) {
        console.error('--- [DEBUG] Top15Dashboard: Error loading incidents ---', err);
        setErrorIncidents('Error al cargar incidencias');
      } finally {
        setLoadingIncidents(false);
      }
    };

    // 3. Fetch Rankings (Recent Incidents)
    const fetchRankings = async () => {
      try {
        setLoadingRankings(true);
        const data = await ProductionService.getRecentIncidents();
        setRecentIncidents(data);
        setErrorRankings(null);
      } catch (err) {
        console.error('--- [DEBUG] Top15Dashboard: Error loading rankings ---', err);
        setErrorRankings('Error al cargar rankings');
      } finally {
        setLoadingRankings(false);
      }
    };

    // 4. Fetch Action Plans
    const fetchActionPlans = async () => {
      try {
        setLoadingActionPlans(true);
        const data = await ProductionService.getActionPlans();
        console.log('--- [DEBUG] Acciones cargadas:', data.length);
        setActionPlans(data);
        setErrorActionPlans(null);
      } catch (err: any) {
        console.error('--- [DEBUG] Top15Dashboard: Error loading action plans ---', err);
        setErrorActionPlans(err.message || 'Error desconocido al cargar acciones');
      } finally {
        setLoadingActionPlans(false);
      }
    };

    // 5. Fetch Workers
    const fetchWorkers = async () => {
      try {
        const data = await MasterDataService.getWorkers();
        setWorkers(data);
      } catch (err) {
        console.error('--- [DEBUG] Top15Dashboard: Error loading workers ---', err);
      }
    };

    // 6. Fetch Master Data for Costs
    const fetchCostData = async () => {
      try {
        const [fm, aux] = await Promise.all([
          MasterDataService.getFormatMaterials(),
          MasterDataService.getAuxiliaries()
        ]);
        setFormatMaterials(fm);
        setAuxiliaries(aux);
      } catch (err) {
        console.error('--- [DEBUG] Top15Dashboard: Error loading cost data ---', err);
      }
    };

    // Fire all requests in parallel
    Promise.all([
      fetchSummary(),
      fetchIncidents(),
      fetchRankings(),
      fetchActionPlans(),
      fetchWorkers(),
      fetchCostData()
    ]);
  };

  const handleCreateAction = async (action: Omit<ActionPlan, 'id' | 'created_at' | 'status' | 'closed_at'>) => {
    console.log('--- [DEBUG] Payload de nueva acción:', action);
    try {
      const newAction = await ProductionService.createActionPlan(action);
      console.log('--- [DEBUG] Resultado del insert SUCCESS:', newAction);
      // Refresh action plans to update list and counters
      const updatedActions = await ProductionService.getActionPlans();
      setActionPlans(updatedActions);
      return true;
    } catch (err: any) {
      console.error('--- [DEBUG] TOP 15: Error al crear acción ---', err);
      alert('Error al crear la acción: ' + (err.message || 'Error desconocido'));
      return false;
    }
  };

  const handleUpdateActionStatus = async (actionId: string, status: 'open' | 'in_progress' | 'closed') => {
    console.log('--- [DEBUG] Cambiando estado de acción:', { actionId, status });
    try {
      const updatedAction = await ProductionService.updateActionPlanStatus(actionId, status);
      setActionPlans(prev => prev.map(a => a.id === actionId ? updatedAction : a));
      console.log('--- [DEBUG] Estado cambiado SUCCESS:', { actionId, status });
      return true;
    } catch (err: any) {
      console.error('--- [DEBUG] TOP 15: Error al cambiar estado ---', err);
      alert('Error al cambiar el estado: ' + (err.message || 'Error desconocido'));
      return false;
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const formatDuration = (minutes: number) => {
    const h = Math.floor(minutes / 60);
    const m = Math.floor(minutes % 60);
    return `${h.toString().padStart(2, '0')}h ${m.toString().padStart(2, '0')}m`;
  };

  const shiftMetrics = useMemo(() => {
    const metrics = activeShifts.map(shift => {
      const shiftLogs = logs.filter(l => l.shift_id === shift.id);
      const shiftIncidents = incidents.filter(i => i.shift_id === shift.id);
      const shiftActivities = activities.filter(a => a.shift_id === shift.id);
      
      // Calculate production
      const producedUnits = shiftActivities.reduce((acc, a) => acc + (a.produced_units || 0), 0);
      const producedKg = shiftActivities.reduce((acc, a) => acc + (a.produced_kg || 0), 0);
      
      // 1. Determine Start Time (Priority: started_at > first activity log)
      let startTimeMs: number | null = shift.started_at ? new Date(shift.started_at).getTime() : null;
      if (!startTimeMs || isNaN(startTimeMs) || new Date(startTimeMs).getFullYear() <= 1970) {
        const activityLogs = shiftLogs
          .filter(log => log.event_type === 'Inicio de actividad')
          .sort((a, b) => new Date(a.event_time).getTime() - new Date(b.event_time).getTime());
        
        if (activityLogs.length > 0) {
          startTimeMs = new Date(activityLogs[0].event_time).getTime();
        }
      }

      // 2. Calculate Total Duration
      const now = Date.now();
      const totalDurationMin = startTimeMs ? Math.max(0, (now - startTimeMs) / (1000 * 60)) : 0;

      // 3. Calculate Wait and Breakdown times
      let waitTime = 0;
      let breakdownTime = 0;
      shiftIncidents.forEach(incident => {
        const start = new Date(incident.started_at).getTime();
        const end = incident.ended_at ? new Date(incident.ended_at).getTime() : now;
        const duration = Math.max(0, (end - start) / (1000 * 60));
        
        if (incident.incident_type === 'espera') waitTime += duration;
        else if (incident.incident_type === 'averia') breakdownTime += duration;
      });

      const productiveTime = Math.max(0, totalDurationMin - waitTime - breakdownTime);
      const openIncidentsCount = shiftIncidents.filter(i => i.status === 'open').length;
      
      // Calculate costs for this shift
      const shiftAssignments = assignments.filter(a => a.shift_id === shift.id);
      
      let shiftLaborCost = 0;
      let shiftAuxiliaryCost = 0;
      
      shiftActivities.forEach(activity => {
        const costs = CostService.calculateActivityCosts(
          activity,
          shiftAssignments,
          formatMaterials,
          auxiliaries
        );
        shiftLaborCost += costs.laborCost;
        shiftAuxiliaryCost += costs.auxiliaryCost;
      });

      return {
        ...shift,
        totalDurationMin,
        waitTime,
        breakdownTime,
        productiveTime,
        producedUnits,
        producedKg,
        openIncidentsCount,
        laborCost: shiftLaborCost,
        auxiliaryCost: shiftAuxiliaryCost,
        totalCost: shiftLaborCost + shiftAuxiliaryCost
      };
    });

    return metrics;
  }, [activeShifts, logs, incidents, activities, assignments, formatMaterials, auxiliaries]);

  const globalMetrics = useMemo(() => {
    const totalProductive = shiftMetrics.reduce((acc, s) => acc + s.productiveTime, 0);
    const totalWait = shiftMetrics.reduce((acc, s) => acc + s.waitTime, 0);
    const totalBreakdown = shiftMetrics.reduce((acc, s) => acc + s.breakdownTime, 0);
    const totalUnits = shiftMetrics.reduce((acc, s) => acc + s.producedUnits, 0);
    const totalKg = shiftMetrics.reduce((acc, s) => acc + s.producedKg, 0);
    const totalCost = shiftMetrics.reduce((acc, s) => acc + (s as any).totalCost, 0);
    const openIncidents = allOpenIncidents.length;

    const metrics = {
      openShifts: activeShifts.length,
      openIncidents,
      totalProductive,
      totalWait,
      totalBreakdown,
      totalUnits,
      totalKg,
      totalCost
    };

    console.log('--- [DEBUG] Top15Dashboard: Global Metrics ---', metrics);
    return metrics;
  }, [activeShifts, allOpenIncidents, shiftMetrics]);

  const actionPlanSummary = useMemo(() => {
    const open = actionPlans.filter(a => a.status === 'open').length;
    const inProgress = actionPlans.filter(a => a.status === 'in_progress').length;
    const closed = actionPlans.filter(a => a.status === 'closed').length;
    
    console.log('--- [DEBUG] Contadores por estado:', { open, inProgress, closed });
    
    const recentActions = actionPlans
      .filter(a => a.status !== 'closed')
      .slice(0, 5);

    return { open, inProgress, closed, recentActions };
  }, [actionPlans]);

  const rankings = useMemo(() => {
    const now = Date.now();

    // 1. Lines with most wait time (from recent incidents)
    const lineWaitTimes: Record<string, { name: string, wait: number }> = {};
    recentIncidents.forEach(incident => {
      if (incident.incident_type !== 'espera') return;
      const line = (incident as any).shift?.line;
      if (!line) return;

      const start = new Date(incident.started_at).getTime();
      const end = incident.ended_at ? new Date(incident.ended_at).getTime() : now;
      const duration = Math.max(0, (end - start) / (1000 * 60));

      if (!lineWaitTimes[line.id]) {
        lineWaitTimes[line.id] = { name: line.name, wait: 0 };
      }
      lineWaitTimes[line.id].wait += duration;
    });
    const topWaitLines = Object.values(lineWaitTimes)
      .sort((a, b) => b.wait - a.wait)
      .slice(0, 5);

    // 2. Lines with most breakdown time (from recent incidents)
    const lineBreakdownTimes: Record<string, { name: string, breakdown: number }> = {};
    recentIncidents.forEach(incident => {
      if (incident.incident_type !== 'averia') return;
      const line = (incident as any).shift?.line;
      if (!line) return;

      const start = new Date(incident.started_at).getTime();
      const end = incident.ended_at ? new Date(incident.ended_at).getTime() : now;
      const duration = Math.max(0, (end - start) / (1000 * 60));

      if (!lineBreakdownTimes[line.id]) {
        lineBreakdownTimes[line.id] = { name: line.name, breakdown: 0 };
      }
      lineBreakdownTimes[line.id].breakdown += duration;
    });
    const topBreakdownLines = Object.values(lineBreakdownTimes)
      .sort((a, b) => b.breakdown - a.breakdown)
      .slice(0, 5);

    // 3. Shifts with most incidents (from recent incidents)
    const shiftIncidentCounts: Record<string, { name: string, lineName: string, count: number, id: string }> = {};
    recentIncidents.forEach(incident => {
      const shift = (incident as any).shift;
      if (!shift) return;

      if (!shiftIncidentCounts[shift.id]) {
        shiftIncidentCounts[shift.id] = { 
          id: shift.id,
          name: shift.shift_name, 
          lineName: shift.line?.name || '??',
          count: 0 
        };
      }
      shiftIncidentCounts[shift.id].count += 1;
    });
    const topIncidentShifts = Object.values(shiftIncidentCounts)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // 4. Lines with most production (from current activities)
    const lineProduction: Record<string, { name: string, units: number, kg: number }> = {};
    activities.forEach(activity => {
      const line = (activity as any).shift?.line;
      if (!line) return;

      if (!lineProduction[line.id]) {
        lineProduction[line.id] = { name: line.name, units: 0, kg: 0 };
      }
      lineProduction[line.id].units += (activity.produced_units || 0);
      lineProduction[line.id].kg += (activity.produced_kg || 0);
    });

    const topProductionLinesUnits = Object.values(lineProduction)
      .sort((a, b) => b.units - a.units)
      .slice(0, 5);

    const topProductionLinesKg = Object.values(lineProduction)
      .sort((a, b) => b.kg - a.kg)
      .slice(0, 5);

    const res = { topWaitLines, topBreakdownLines, topIncidentShifts, topProductionLinesUnits, topProductionLinesKg };
    console.log('--- [DEBUG] TOP 15: Rankings calculated ---', res);
    return res;
  }, [recentIncidents, activities]);

  if (view === 'action_plans') {
    return (
      <ActionPlanView 
        actionPlans={actionPlans} 
        incidents={[...allOpenIncidents, ...recentIncidents]}
        workers={workers}
        onBack={() => setView('dashboard')}
        onCreateAction={handleCreateAction}
        onUpdateStatus={handleUpdateActionStatus}
      />
    );
  }

  return (
    <div className="space-y-12 pb-20">
      {/* A. Resumen General */}
      {loadingSummary ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8 gap-6 animate-pulse">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="bg-slate-50 rounded-[2rem] p-8 border border-slate-100 shadow-sm h-40 flex items-center justify-center">
              <Loader2 className="w-8 h-8 text-slate-300 animate-spin" />
            </div>
          ))}
        </div>
      ) : errorSummary ? (
        <div className="bg-red-50 border border-red-100 rounded-[2rem] p-8 text-center">
          <p className="text-red-600 font-bold uppercase tracking-widest text-sm">{errorSummary}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-blue-50/50 rounded-[2rem] p-8 border border-blue-100 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center gap-4 mb-6">
              <div className="p-3 bg-blue-100 rounded-2xl text-blue-600">
                <Factory className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold uppercase tracking-widest text-blue-600/80">Turnos Abiertos</span>
            </div>
            <p className="text-5xl font-black text-blue-700 leading-none">{globalMetrics.openShifts}</p>
          </div>

          <div className="bg-emerald-50/50 rounded-[2rem] p-8 border border-emerald-100 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center gap-4 mb-6">
              <div className="p-3 bg-emerald-100 rounded-2xl text-emerald-600">
                <Package className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold uppercase tracking-widest text-emerald-600/80">Unidades Totales</span>
            </div>
            <p className="text-5xl font-black text-emerald-700 leading-none">{globalMetrics.totalUnits.toLocaleString()}</p>
          </div>

          <div className="bg-emerald-50/50 rounded-[2rem] p-8 border border-emerald-100 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center gap-4 mb-6">
              <div className="p-3 bg-emerald-100 rounded-2xl text-emerald-600">
                <Scale className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold uppercase tracking-widest text-emerald-600/80">Kilos Totales</span>
            </div>
            <p className="text-5xl font-black text-emerald-700 leading-none">{globalMetrics.totalKg.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</p>
          </div>

          <div className="bg-amber-50/50 rounded-[2rem] p-8 border border-amber-100 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center gap-4 mb-6">
              <div className="p-3 bg-amber-100 rounded-2xl text-amber-600">
                <DollarSign className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold uppercase tracking-widest text-amber-600/80">Coste Total</span>
            </div>
            <p className="text-5xl font-black text-amber-700 leading-none">{globalMetrics.totalCost.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })} €</p>
          </div>

          <div className="bg-emerald-50/50 rounded-[2rem] p-8 border border-emerald-100 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center gap-4 mb-6">
              <div className="p-3 bg-emerald-100 rounded-2xl text-emerald-600">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold uppercase tracking-widest text-emerald-600/80">T. Productivo</span>
            </div>
            <p className="text-4xl font-black text-emerald-700 leading-none">{formatDuration(globalMetrics.totalProductive)}</p>
          </div>

          <div className="bg-orange-50/50 rounded-[2rem] p-8 border border-orange-100 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center gap-4 mb-6">
              <div className="p-3 bg-orange-100 rounded-2xl text-orange-600">
                <Clock className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold uppercase tracking-widest text-orange-600/80">T. Espera</span>
            </div>
            <p className="text-4xl font-black text-orange-700 leading-none">{formatDuration(globalMetrics.totalWait)}</p>
          </div>

          <div className="bg-red-50/50 rounded-[2rem] p-8 border border-red-100 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center gap-4 mb-6">
              <div className="p-3 bg-red-100 rounded-2xl text-red-600">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold uppercase tracking-widest text-red-600/80">T. Avería</span>
            </div>
            <p className="text-4xl font-black text-red-700 leading-none">{formatDuration(globalMetrics.totalBreakdown)}</p>
          </div>

          <div className="bg-rose-50/50 rounded-[2rem] p-8 border border-rose-100 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center gap-4 mb-6">
              <div className="p-3 bg-rose-100 rounded-2xl text-rose-600">
                <AlertCircle className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold uppercase tracking-widest text-rose-600/80">Incidencias Abiertas</span>
            </div>
            <p className="text-5xl font-black text-rose-700 leading-none">{globalMetrics.openIncidents}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* B. Incidencias Abiertas */}
        <div className="lg:col-span-2 space-y-8">
          <div className="flex items-center justify-between">
            <h3 className="text-2xl font-black uppercase tracking-tight text-slate-900 flex items-center gap-3">
              <AlertTriangle className="w-8 h-8 text-red-600" />
              Incidencias Abiertas Actuales
            </h3>
            {!loadingIncidents && (
              <span className="px-4 py-2 bg-red-100 text-red-700 text-xs font-black rounded-full uppercase tracking-widest shadow-sm">
                {allOpenIncidents.length} Activas
              </span>
            )}
          </div>

          <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden min-h-[400px]">
            {loadingIncidents ? (
              <div className="flex flex-col items-center justify-center h-full py-24">
                <Loader2 className="w-10 h-10 text-slate-300 animate-spin mb-4" />
                <p className="text-xs font-black uppercase tracking-widest text-slate-400">Cargando incidencias...</p>
              </div>
            ) : errorIncidents ? (
              <div className="py-24 text-center text-red-400">
                <AlertCircle className="w-16 h-16 mx-auto mb-6 opacity-20" />
                <p className="font-bold uppercase tracking-widest text-sm">{errorIncidents}</p>
              </div>
            ) : allOpenIncidents.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/80 border-b border-slate-100">
                      <th className="px-8 py-5 text-xs font-black uppercase tracking-widest text-slate-400">Tipo</th>
                      <th className="px-8 py-5 text-xs font-black uppercase tracking-widest text-slate-400">Causa / Categoría</th>
                      <th className="px-8 py-5 text-xs font-black uppercase tracking-widest text-slate-400">Línea / Turno</th>
                      <th className="px-8 py-5 text-xs font-black uppercase tracking-widest text-slate-400">Inicio / Duración</th>
                      <th className="px-8 py-5 text-xs font-black uppercase tracking-widest text-slate-400">Estado</th>
                      <th className="px-8 py-5 text-xs font-black uppercase tracking-widest text-slate-400 text-right">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {allOpenIncidents.map((incident) => {
                      const durationMin = Math.floor((Date.now() - new Date(incident.started_at).getTime()) / (1000 * 60));
                      const isHighDuration = durationMin > 60; // Highlight if open for more than 1 hour
                      
                      return (
                        <tr key={incident.id} className="hover:bg-slate-50/80 transition-colors group">
                          <td className="px-8 py-6">
                            <span className={cn(
                              "px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest inline-flex items-center gap-1.5",
                              incident.incident_type === 'espera' ? "bg-orange-100 text-orange-700" : "bg-red-100 text-red-700"
                            )}>
                              {incident.incident_type === 'espera' ? <Clock className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                              {incident.incident_type}
                            </span>
                          </td>
                          <td className="px-8 py-6">
                            <p className="text-base font-black text-slate-800 uppercase mb-1">{incident.cause || 'Sin causa'}</p>
                            <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">{incident.cause_category || 'General'}</p>
                          </td>
                          <td className="px-8 py-6">
                            <p className="text-base font-black text-slate-800 uppercase mb-1">{(incident as any).shift?.line?.name || '??'}</p>
                            <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">{(incident as any).shift?.shift_name || '??'}</p>
                          </td>
                          <td className="px-8 py-6">
                            <p className="text-base font-black text-slate-800 mb-1">{new Date(incident.started_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                            <p className={cn(
                              "text-[10px] font-black uppercase tracking-widest",
                              isHighDuration ? "text-red-600 animate-pulse" : "text-slate-500"
                            )}>
                              {formatDuration(durationMin)}
                            </p>
                          </td>
                          <td className="px-8 py-6">
                            <span className="px-3 py-1.5 bg-rose-50 text-rose-600 text-[10px] font-black rounded-lg uppercase tracking-widest">
                              {incident.status === 'open' ? 'Abierta' : incident.status}
                            </span>
                          </td>
                          <td className="px-8 py-6 text-right">
                            <button 
                              onClick={() => onShiftSelect?.(incident.shift_id)}
                              className="p-3 bg-white border border-slate-200 hover:border-blue-300 hover:bg-blue-50 rounded-xl text-slate-400 hover:text-blue-600 transition-all shadow-sm group-hover:shadow"
                            >
                              <ChevronRight className="w-5 h-5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="py-32 text-center text-slate-400 flex flex-col items-center justify-center">
                <div className="w-24 h-24 bg-emerald-50 rounded-full flex items-center justify-center mb-6">
                  <CheckCircle2 className="w-12 h-12 text-emerald-400" />
                </div>
                <p className="font-black uppercase tracking-widest text-sm text-slate-500">No hay incidencias abiertas</p>
                <p className="text-xs font-medium text-slate-400 mt-2">La planta está operando con normalidad</p>
              </div>
            )}
          </div>
        </div>

        {/* C. Acciones Abiertas */}
        <div className="space-y-8">
          <div className="flex items-center justify-between">
            <h3 className="text-2xl font-black uppercase tracking-tight text-slate-900 flex items-center gap-3">
              <ClipboardList className="w-8 h-8 text-amber-600" />
              Plan de Acción
            </h3>
          </div>

          <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm p-8 space-y-8 min-h-[400px] flex flex-col">
            {loadingActionPlans ? (
              <div className="flex flex-col items-center justify-center flex-1 py-20">
                <Loader2 className="w-10 h-10 text-slate-300 animate-spin mb-4" />
                <p className="text-xs font-black uppercase tracking-widest text-slate-400">Cargando acciones...</p>
              </div>
            ) : errorActionPlans ? (
              <div className="py-20 text-center text-red-400 flex-1">
                <AlertCircle className="w-16 h-16 mx-auto mb-6 opacity-20" />
                <p className="font-bold uppercase tracking-widest text-sm">{errorActionPlans}</p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-6">
                  <div className="bg-emerald-50/80 rounded-3xl p-6 text-center border border-emerald-100/50">
                    <p className="text-xs font-black uppercase tracking-widest text-emerald-600/80 mb-2">Abiertas</p>
                    <p className="text-5xl font-black text-emerald-700">{actionPlanSummary.open}</p>
                  </div>
                  <div className="bg-blue-50/80 rounded-3xl p-6 text-center border border-blue-100/50">
                    <p className="text-xs font-black uppercase tracking-widest text-blue-600/80 mb-2">En Curso</p>
                    <p className="text-5xl font-black text-blue-700">{actionPlanSummary.inProgress}</p>
                  </div>
                </div>

                <div className="space-y-6 flex-1">
                  <p className="text-xs font-black uppercase tracking-widest text-slate-400 border-b border-slate-100 pb-2">Acciones Recientes</p>
                  {actionPlanSummary.recentActions.length > 0 ? (
                    <div className="space-y-4">
                      {actionPlanSummary.recentActions.map((action) => (
                        <div key={action.id} className="p-5 bg-slate-50 hover:bg-slate-100 transition-colors rounded-2xl border border-slate-200 shadow-sm group">
                          <div className="flex items-start justify-between gap-4 mb-3">
                            <p className="text-sm font-black text-slate-800 leading-tight group-hover:text-blue-600 transition-colors">
                              {action.action_text || action.title || 'Sin título'}
                            </p>
                            <span className={cn(
                              "px-2 py-1 rounded-md text-[9px] font-black uppercase tracking-widest shrink-0",
                              action.priority === 'high' || action.priority === 'critical' ? "bg-red-100 text-red-700" : "bg-slate-200 text-slate-600"
                            )}>
                              {action.priority || 'media'}
                            </span>
                          </div>
                          <div className="flex items-center justify-between mt-auto">
                            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest flex items-center gap-1.5">
                              <UserIcon className="w-3 h-3" />
                              {action.responsible || action.assigned_to || 'Sin asignar'}
                            </p>
                            <span className={cn(
                              "text-[10px] font-black uppercase tracking-widest flex items-center gap-1",
                              action.status === 'in_progress' ? "text-blue-600" : action.status === 'closed' ? "text-slate-400" : "text-emerald-600"
                            )}>
                              {action.status === 'in_progress' && <Loader2 className="w-3 h-3 animate-spin" />}
                              {action.status === 'in_progress' ? 'En Curso' : action.status === 'closed' ? 'Cerrada' : 'Abierta'}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="py-16 text-center text-slate-300 flex flex-col items-center">
                      <ClipboardList className="w-12 h-12 mb-4 opacity-20" />
                      <p className="text-xs font-black uppercase tracking-widest">No hay acciones pendientes</p>
                    </div>
                  )}
                </div>

                <button 
                  onClick={() => setView('action_plans')}
                  className="w-full py-4 bg-slate-900 hover:bg-amber-600 text-white rounded-full font-bold uppercase tracking-widest text-xs transition-all flex items-center justify-center gap-2 mt-auto shadow-md hover:shadow-lg"
                >
                  Ver Plan Completo
                  <ArrowUpRight className="w-5 h-5" />
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* D. Ranking Simple */}
      <div className="space-y-8">
        <h3 className="text-2xl font-black uppercase tracking-tight text-slate-900 flex items-center gap-3">
          <BarChart3 className="w-8 h-8 text-indigo-600" />
          Ranking de Operaciones
        </h3>

        {loadingRankings ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-white rounded-[2rem] border border-slate-200 shadow-sm p-8 h-[350px] flex items-center justify-center">
                <Loader2 className="w-10 h-10 text-slate-200 animate-spin" />
              </div>
            ))}
          </div>
        ) : errorRankings ? (
          <div className="bg-red-50 border border-red-100 rounded-[2rem] p-8 text-center">
            <p className="text-red-600 font-bold uppercase tracking-widest text-sm">{errorRankings}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {/* Top Production Lines (Units) */}
            <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm p-8 hover:shadow-md transition-shadow">
              <div className="flex items-center gap-4 mb-8 border-b border-slate-100 pb-4">
                <div className="p-3 bg-emerald-50 rounded-2xl text-emerald-600">
                  <Package className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-black uppercase tracking-widest text-slate-500">Líneas: Top Unidades</h4>
              </div>
              <div className="space-y-5">
                {rankings.topProductionLinesUnits.map((line, idx) => (
                  <div key={idx} className="flex items-center justify-between group">
                    <div className="flex items-center gap-4">
                      <span className="text-xl font-black text-slate-200 group-hover:text-emerald-200 transition-colors">0{idx + 1}</span>
                      <span className="text-base font-black text-slate-700 uppercase">{line.name}</span>
                    </div>
                    <span className="text-lg font-black text-emerald-600 bg-emerald-50 px-3 py-1 rounded-lg">{line.units.toLocaleString()}</span>
                  </div>
                ))}
                {rankings.topProductionLinesUnits.length === 0 && (
                  <div className="py-12 flex flex-col items-center justify-center text-slate-300">
                    <BarChart3 className="w-10 h-10 mb-3 opacity-20" />
                    <p className="text-xs font-black uppercase tracking-widest">Sin datos</p>
                  </div>
                )}
              </div>
            </div>

            {/* Top Production Lines (Kg) */}
            <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm p-8 hover:shadow-md transition-shadow">
              <div className="flex items-center gap-4 mb-8 border-b border-slate-100 pb-4">
                <div className="p-3 bg-emerald-50 rounded-2xl text-emerald-600">
                  <Scale className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-black uppercase tracking-widest text-slate-500">Líneas: Top Kilos</h4>
              </div>
              <div className="space-y-5">
                {rankings.topProductionLinesKg.map((line, idx) => (
                  <div key={idx} className="flex items-center justify-between group">
                    <div className="flex items-center gap-4">
                      <span className="text-xl font-black text-slate-200 group-hover:text-emerald-200 transition-colors">0{idx + 1}</span>
                      <span className="text-base font-black text-slate-700 uppercase">{line.name}</span>
                    </div>
                    <span className="text-lg font-black text-emerald-600 bg-emerald-50 px-3 py-1 rounded-lg">{line.kg.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</span>
                  </div>
                ))}
                {rankings.topProductionLinesKg.length === 0 && (
                  <div className="py-12 flex flex-col items-center justify-center text-slate-300">
                    <BarChart3 className="w-10 h-10 mb-3 opacity-20" />
                    <p className="text-xs font-black uppercase tracking-widest">Sin datos</p>
                  </div>
                )}
              </div>
            </div>

            {/* Top Wait Lines */}
            <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm p-8 hover:shadow-md transition-shadow">
              <div className="flex items-center gap-4 mb-8 border-b border-slate-100 pb-4">
                <div className="p-3 bg-orange-50 rounded-2xl text-orange-600">
                  <Clock className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-black uppercase tracking-widest text-slate-500">Líneas: Top Espera</h4>
              </div>
              <div className="space-y-5">
                {rankings.topWaitLines.map((line, idx) => (
                  <div key={idx} className="flex items-center justify-between group">
                    <div className="flex items-center gap-4">
                      <span className="text-xl font-black text-slate-200 group-hover:text-orange-200 transition-colors">0{idx + 1}</span>
                      <span className="text-base font-black text-slate-700 uppercase">{line.name}</span>
                    </div>
                    <span className="text-lg font-black text-orange-600 bg-orange-50 px-3 py-1 rounded-lg">{formatDuration(line.wait)}</span>
                  </div>
                ))}
                {rankings.topWaitLines.length === 0 && (
                  <div className="py-12 flex flex-col items-center justify-center text-slate-300">
                    <BarChart3 className="w-10 h-10 mb-3 opacity-20" />
                    <p className="text-xs font-black uppercase tracking-widest">Sin datos</p>
                  </div>
                )}
              </div>
            </div>

            {/* Top Breakdown Lines */}
            <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm p-8 hover:shadow-md transition-shadow">
              <div className="flex items-center gap-4 mb-8 border-b border-slate-100 pb-4">
                <div className="p-3 bg-red-50 rounded-2xl text-red-600">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-black uppercase tracking-widest text-slate-500">Líneas: Top Avería</h4>
              </div>
              <div className="space-y-5">
                {rankings.topBreakdownLines.map((line, idx) => (
                  <div key={idx} className="flex items-center justify-between group">
                    <div className="flex items-center gap-4">
                      <span className="text-xl font-black text-slate-200 group-hover:text-red-200 transition-colors">0{idx + 1}</span>
                      <span className="text-base font-black text-slate-700 uppercase">{line.name}</span>
                    </div>
                    <span className="text-lg font-black text-red-600 bg-red-50 px-3 py-1 rounded-lg">{formatDuration(line.breakdown)}</span>
                  </div>
                ))}
                {rankings.topBreakdownLines.length === 0 && (
                  <div className="py-12 flex flex-col items-center justify-center text-slate-300">
                    <BarChart3 className="w-10 h-10 mb-3 opacity-20" />
                    <p className="text-xs font-black uppercase tracking-widest">Sin datos</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Refresh Footer */}
      <div className="flex justify-center pt-8">
        <button 
          onClick={fetchData}
          className="flex items-center gap-3 px-10 py-5 bg-white hover:bg-slate-50 text-slate-600 rounded-full border border-slate-200 shadow-sm hover:shadow-md transition-all text-sm font-black uppercase tracking-widest"
        >
          <History className="w-6 h-6" />
          Actualizar Datos TOP 15
        </button>
      </div>
    </div>
  );
}

interface ActionPlanViewProps {
  actionPlans: ActionPlan[];
  incidents: Incident[];
  workers: Worker[];
  onBack: () => void;
  onCreateAction: (action: Omit<ActionPlan, 'id' | 'created_at' | 'status' | 'closed_at'>) => Promise<boolean>;
  onUpdateStatus: (actionId: string, status: 'open' | 'in_progress' | 'closed') => Promise<boolean>;
}

function ActionPlanView({ actionPlans, incidents, workers, onBack, onCreateAction, onUpdateStatus }: ActionPlanViewProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredActions = useMemo(() => {
    console.log('--- [DEBUG] Aplicando filtro:', statusFilter);
    return actionPlans.filter(action => {
      const matchesStatus = statusFilter === 'all' || action.status === statusFilter;
      const matchesSearch = (action.action_text || '').toLowerCase().includes(searchQuery.toLowerCase()) || 
                           (action.responsible || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                           (action.problem || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                           (action.action_number || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                           (action.comments || '').toLowerCase().includes(searchQuery.toLowerCase());
      return matchesStatus && matchesSearch;
    });
  }, [actionPlans, statusFilter, searchQuery]);

  return (
    <div className="space-y-8 pb-20">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button 
            onClick={onBack}
            className="p-3 hover:bg-slate-100 rounded-2xl text-slate-400 transition-all"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <div>
            <h2 className="text-3xl font-black text-slate-900 uppercase tracking-tight">Plan de Acción</h2>
            <p className="text-slate-500 font-medium">Gestión de acciones correctivas y preventivas</p>
          </div>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-6 py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-2xl font-bold uppercase tracking-widest text-xs transition-all shadow-lg shadow-amber-200"
        >
          <Plus className="w-5 h-5" />
          Nueva Acción
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-3xl border border-slate-200 p-4 flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input 
            type="text"
            placeholder="Buscar por acción, responsable o incidencia..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-3 bg-slate-50 border-none rounded-2xl text-sm font-medium focus:ring-2 focus:ring-amber-500 transition-all"
          />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Filter className="w-5 h-5 text-slate-400 mr-2" />
          {['all', 'open', 'in_progress', 'closed'].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={cn(
                "px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                statusFilter === status 
                  ? "bg-slate-900 text-white" 
                  : "bg-slate-100 text-slate-500 hover:bg-slate-200"
              )}
            >
              {status === 'all' ? 'Todos' : status === 'in_progress' ? 'En Curso' : status === 'open' ? 'Abierta' : 'Cerrada'}
            </button>
          ))}
        </div>
      </div>

      {/* Actions List */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Column: Open */}
        <div className="bg-slate-50/50 rounded-[2rem] border border-slate-200 p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-sm font-black uppercase tracking-widest text-emerald-600 flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
              Abiertas
            </h4>
            <span className="px-2.5 py-1 bg-emerald-100 text-emerald-700 text-[10px] font-black rounded-lg">
              {filteredActions.filter(a => a.status === 'open').length}
            </span>
          </div>
          <div className="space-y-4 flex-1">
            {filteredActions.filter(a => a.status === 'open').map((action) => (
              <ActionCard key={action.id} action={action} onUpdateStatus={onUpdateStatus} />
            ))}
            {filteredActions.filter(a => a.status === 'open').length === 0 && (
              <div className="py-12 text-center text-slate-400 border-2 border-dashed border-slate-200 rounded-2xl">
                <p className="text-[10px] font-black uppercase tracking-widest">Vacío</p>
              </div>
            )}
          </div>
        </div>

        {/* Column: In Progress */}
        <div className="bg-slate-50/50 rounded-[2rem] border border-slate-200 p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-sm font-black uppercase tracking-widest text-blue-600 flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-blue-500"></div>
              En Curso
            </h4>
            <span className="px-2.5 py-1 bg-blue-100 text-blue-700 text-[10px] font-black rounded-lg">
              {filteredActions.filter(a => a.status === 'in_progress').length}
            </span>
          </div>
          <div className="space-y-4 flex-1">
            {filteredActions.filter(a => a.status === 'in_progress').map((action) => (
              <ActionCard key={action.id} action={action} onUpdateStatus={onUpdateStatus} />
            ))}
            {filteredActions.filter(a => a.status === 'in_progress').length === 0 && (
              <div className="py-12 text-center text-slate-400 border-2 border-dashed border-slate-200 rounded-2xl">
                <p className="text-[10px] font-black uppercase tracking-widest">Vacío</p>
              </div>
            )}
          </div>
        </div>

        {/* Column: Closed */}
        <div className="bg-slate-50/50 rounded-[2rem] border border-slate-200 p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-sm font-black uppercase tracking-widest text-slate-500 flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-slate-400"></div>
              Cerradas
            </h4>
            <span className="px-2.5 py-1 bg-slate-200 text-slate-600 text-[10px] font-black rounded-lg">
              {filteredActions.filter(a => a.status === 'closed').length}
            </span>
          </div>
          <div className="space-y-4 flex-1">
            {filteredActions.filter(a => a.status === 'closed').map((action) => (
              <ActionCard key={action.id} action={action} onUpdateStatus={onUpdateStatus} />
            ))}
            {filteredActions.filter(a => a.status === 'closed').length === 0 && (
              <div className="py-12 text-center text-slate-400 border-2 border-dashed border-slate-200 rounded-2xl">
                <p className="text-[10px] font-black uppercase tracking-widest">Vacío</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {isModalOpen && (
        <NewActionModal 
          incidents={incidents}
          workers={workers}
          onClose={() => setIsModalOpen(false)}
          onSave={async (data) => {
            const success = await onCreateAction(data);
            if (success) setIsModalOpen(false);
          }}
        />
      )}
    </div>
  );
}

function ActionCard({ action, onUpdateStatus }: { action: ActionPlan, onUpdateStatus: (id: string, status: 'open' | 'in_progress' | 'closed') => Promise<boolean>, key?: React.Key }) {
  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all group flex flex-col gap-3">
      <div className="flex justify-between items-start gap-2">
        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">#{action.action_number || '---'}</span>
        <span className={cn(
          "px-2 py-1 rounded-md text-[9px] font-black uppercase tracking-widest shrink-0",
          action.priority === 'high' || action.priority === 'critical' ? "bg-red-100 text-red-700" : "bg-slate-100 text-slate-600"
        )}>
          {action.priority || 'media'}
        </span>
      </div>
      
      <div>
        <p className="text-xs font-bold text-slate-500 uppercase line-clamp-1 mb-1" title={action.problem || ''}>{action.problem || 'Sin problema'}</p>
        <p className="text-sm font-black text-slate-800 leading-tight line-clamp-3" title={action.action_text || ''}>{action.action_text || 'Sin acción'}</p>
      </div>

      <div className="mt-auto pt-3 border-t border-slate-100 flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[10px] text-slate-600 font-bold uppercase">
            <UserIcon className="w-3 h-3" />
            <span className="truncate max-w-[100px]">{action.responsible || 'Sin asignar'}</span>
          </div>
          {action.due_date && (
            <div className="flex items-center gap-1.5 text-[10px] text-amber-600 font-bold">
              <CalendarIcon className="w-3 h-3" />
              <span>{new Date(action.due_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
            </div>
          )}
        </div>
        
        <select 
          value={action.status}
          onChange={(e) => onUpdateStatus(action.id, e.target.value as any)}
          className={cn(
            "w-full px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border-none focus:ring-2 focus:ring-slate-200 cursor-pointer transition-colors mt-2",
            action.status === 'open' ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100" :
            action.status === 'in_progress' ? "bg-blue-50 text-blue-700 hover:bg-blue-100" :
            "bg-slate-100 text-slate-600 hover:bg-slate-200"
          )}
        >
          <option value="open">Abierta</option>
          <option value="in_progress">En Curso</option>
          <option value="closed">Cerrada</option>
        </select>
      </div>
    </div>
  );
}

interface NewActionModalProps {
  incidents: Incident[];
  workers: Worker[];
  onClose: () => void;
  onSave: (data: Omit<ActionPlan, 'id' | 'created_at' | 'status' | 'closed_at'>) => Promise<void>;
}

function NewActionModal({ incidents, workers, onClose, onSave }: NewActionModalProps) {
  const [formData, setFormData] = useState({
    problem: '',
    action_text: '',
    incident_id: '',
    responsible: '',
    priority: 'medium' as ActionPlan['priority'],
    due_date: ''
  });
  const [isSaving, setIsSaving] = useState(false);
  const [isManualResponsible, setIsManualResponsible] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.action_text) return;

    setIsSaving(true);
    try {
      await onSave(formData);
    } finally {
      setIsSaving(false);
    }
  };

  const sortedIncidents = useMemo(() => {
    // Combine and remove duplicates by ID
    const combined = [...incidents];
    const unique = combined.filter((v, i, a) => a.findIndex(t => (t.id === v.id)) === i);
    return unique.sort((a, b) => new Date(b.started_at).getTime() - new Date(a.started_at).getTime());
  }, [incidents]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-white rounded-[32px] w-full max-w-lg overflow-hidden shadow-2xl"
      >
        <div className="p-8 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-2xl font-black text-slate-900 uppercase tracking-tight">Nueva Acción</h3>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-xl text-slate-400 transition-all">
            <Plus className="w-6 h-6 rotate-45" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Incidencia Asociada (Opcional)</label>
            <select 
              value={formData.incident_id}
              onChange={(e) => setFormData(prev => ({ ...prev, incident_id: e.target.value }))}
              className="w-full px-5 py-4 bg-slate-50 border-none rounded-2xl text-sm font-bold focus:ring-2 focus:ring-amber-500 transition-all"
            >
              <option value="">Seleccionar incidencia...</option>
              {sortedIncidents.map(inc => (
                <option key={inc.id} value={inc.id}>
                  {inc.incident_type.toUpperCase()} - {inc.cause || 'Sin causa'} ({(inc as any).shift?.line?.name} - {new Date(inc.started_at).toLocaleDateString()})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Problema / Descripción *</label>
            <input 
              required
              type="text"
              value={formData.problem}
              onChange={(e) => setFormData(prev => ({ ...prev, problem: e.target.value }))}
              placeholder="Ej: Falla en sensor de presión"
              className="w-full px-5 py-4 bg-slate-50 border-none rounded-2xl text-sm font-bold focus:ring-2 focus:ring-amber-500 transition-all"
            />
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Acción Correctiva *</label>
            <input 
              required
              type="text"
              value={formData.action_text}
              onChange={(e) => setFormData(prev => ({ ...prev, action_text: e.target.value }))}
              placeholder="Ej: Revisar sensor de presión"
              className="w-full px-5 py-4 bg-slate-50 border-none rounded-2xl text-sm font-bold focus:ring-2 focus:ring-amber-500 transition-all"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between ml-1">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Responsable</label>
                <button 
                  type="button"
                  onClick={() => setIsManualResponsible(!isManualResponsible)}
                  className="text-[8px] font-black uppercase text-amber-600 hover:underline"
                >
                  {isManualResponsible ? 'Usar Lista' : 'Texto Manual'}
                </button>
              </div>
              {isManualResponsible || workers.length === 0 ? (
                <input 
                  type="text"
                  value={formData.responsible}
                  onChange={(e) => setFormData(prev => ({ ...prev, responsible: e.target.value }))}
                  placeholder="Nombre..."
                  className="w-full px-5 py-4 bg-slate-50 border-none rounded-2xl text-sm font-bold focus:ring-2 focus:ring-amber-500 transition-all"
                />
              ) : (
                <select 
                  value={formData.responsible}
                  onChange={(e) => setFormData(prev => ({ ...prev, responsible: e.target.value }))}
                  className="w-full px-5 py-4 bg-slate-50 border-none rounded-2xl text-sm font-bold focus:ring-2 focus:ring-amber-500 transition-all"
                >
                  <option value="">Seleccionar responsable...</option>
                  {workers.map(w => (
                    <option key={w.id} value={w.full_name}>
                      {w.full_name} {w.employee_code ? `(${w.employee_code})` : ''}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Prioridad</label>
              <select 
                value={formData.priority}
                onChange={(e) => setFormData(prev => ({ ...prev, priority: e.target.value as any }))}
                className="w-full px-5 py-4 bg-slate-50 border-none rounded-2xl text-sm font-bold focus:ring-2 focus:ring-amber-500 transition-all"
              >
                <option value="low">Baja</option>
                <option value="medium">Media</option>
                <option value="high">Alta</option>
                <option value="critical">Crítica</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Fecha Límite</label>
            <input 
              type="date"
              value={formData.due_date}
              onChange={(e) => setFormData(prev => ({ ...prev, due_date: e.target.value }))}
              className="w-full px-5 py-4 bg-slate-50 border-none rounded-2xl text-sm font-bold focus:ring-2 focus:ring-amber-500 transition-all"
            />
          </div>

          <div className="flex gap-4 pt-4">
            <button 
              type="button"
              onClick={onClose}
              className="flex-1 py-4 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-2xl font-bold uppercase tracking-widest text-xs transition-all"
            >
              Cancelar
            </button>
            <button 
              type="submit"
              disabled={isSaving}
              className="flex-1 py-4 bg-amber-600 hover:bg-amber-700 text-white rounded-2xl font-bold uppercase tracking-widest text-xs transition-all shadow-lg shadow-amber-200 disabled:opacity-50"
            >
              {isSaving ? 'Guardando...' : 'Crear Acción'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
