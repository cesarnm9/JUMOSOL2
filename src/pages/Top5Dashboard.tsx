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
  Package,
  Scale,
  DollarSign
} from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { Shift, ShiftLog, Incident, Line, LevelConfig, ShiftActivity, WorkerAssignment, FormatMaterial, Auxiliary } from '@/src/types';
import { ProductionService } from '@/src/services/productionService';
import { MasterDataService } from '@/src/services/masterDataService';
import { CostService } from '@/src/services/costService';

interface Top5DashboardProps {
  level: LevelConfig;
  onShiftSelect?: (shiftId: string) => void;
}

export default function Top5Dashboard({ level, onShiftSelect }: Top5DashboardProps) {
  const [activeShifts, setActiveShifts] = useState<Shift[]>([]);
  const [logs, setLogs] = useState<ShiftLog[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [activities, setActivities] = useState<ShiftActivity[]>([]);
  const [assignments, setAssignments] = useState<WorkerAssignment[]>([]);
  const [formatMaterials, setFormatMaterials] = useState<FormatMaterial[]>([]);
  const [auxiliaries, setAuxiliaries] = useState<Auxiliary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [shifts, logs, incidents, activities, assignments, materials, auxData] = await Promise.all([
        ProductionService.getShifts(),
        ProductionService.getAllShiftLogs(),
        ProductionService.getAllIncidents(),
        ProductionService.getAllShiftActivities(),
        ProductionService.getAllWorkerAssignments(),
        MasterDataService.getFormatMaterials(),
        MasterDataService.getAuxiliaries()
      ]);
      
      const today = new Date().toISOString().split('T')[0];
      const todayShifts = shifts.filter(s => s.shift_date === today);
      const shiftIds = todayShifts.map(s => s.id);
      
      setActiveShifts(todayShifts);
      setLogs(logs.filter(l => shiftIds.includes(l.shift_id)));
      setIncidents(incidents.filter(i => shiftIds.includes(i.shift_id)));
      setActivities(activities.filter(a => shiftIds.includes(a.shift_id)));
      setAssignments(assignments.filter(a => shiftIds.includes(a.shift_id)));
      setFormatMaterials(materials);
      setAuxiliaries(auxData);
      
      console.log('--- [DEBUG] Top5Dashboard: Turnos cargados ---', {
        totalShifts: shifts.length,
        todayShifts: todayShifts.length,
        openShifts: todayShifts.filter(s => s.status === 'active').length,
        closedShifts: todayShifts.filter(s => s.status !== 'active').length
      });
      
      setError(null);
    } catch (err) {
      console.error('--- [DEBUG] Top5Dashboard.fetchData ERROR ---', err);
      setError('Error al cargar los datos operativos.');
    } finally {
      setIsLoading(false);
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
      
      // Calculate costs
      let shiftLaborCost = 0;
      let shiftAuxiliaryCost = 0;

      shiftActivities.forEach(activity => {
        const activityAssignments = assignments.filter(as => as.shift_id === shift.id);
        const activityCosts = CostService.calculateActivityCosts(
          activity,
          activityAssignments,
          formatMaterials,
          auxiliaries
        );
        shiftLaborCost += activityCosts.laborCost;
        shiftAuxiliaryCost += activityCosts.auxiliaryCost;
      });

      const totalCost = shiftLaborCost + shiftAuxiliaryCost;
      
      // --- LOGIC SYNCED WITH PRODUCTION DASHBOARD ---
      
      // 1. Determine Start Time (Priority: started_at > first activity log)
      let startTimeMs: number | null = shift.started_at ? new Date(shift.started_at).getTime() : null;
      let debugMode = 'shifts.started_at';

      if (!startTimeMs || isNaN(startTimeMs) || new Date(startTimeMs).getFullYear() <= 1970) {
        const activityLogs = shiftLogs
          .filter(log => log.event_type === 'Inicio de actividad')
          .sort((a, b) => new Date(a.event_time).getTime() - new Date(b.event_time).getTime());
        
        if (activityLogs.length > 0) {
          startTimeMs = new Date(activityLogs[0].event_time).getTime();
          debugMode = 'shift_log.inicio_actividad';
        }
      }

      // 2. Calculate Total Duration
      const now = Date.now();
      const totalDurationMin = startTimeMs ? Math.max(0, (now - startTimeMs) / (1000 * 60)) : 0;

      // 3. Calculate Wait and Breakdown times (All incidents: open and closed)
      let waitTime = 0;
      let breakdownTime = 0;
      shiftIncidents.forEach(incident => {
        const start = new Date(incident.started_at).getTime();
        const end = incident.ended_at ? new Date(incident.ended_at).getTime() : now;
        const duration = Math.max(0, (end - start) / (1000 * 60));
        
        if (incident.incident_type === 'espera') waitTime += duration;
        else if (incident.incident_type === 'averia') breakdownTime += duration;
      });

      // 4. Calculate Productive Time
      const productiveTime = Math.max(0, totalDurationMin - waitTime - breakdownTime);
      const openIncidentsCount = shiftIncidents.filter(i => i.status === 'open').length;

      // 5. Determine current status
      let currentStatus = 'SIN ACTIVIDAD';
      const lastLog = shiftLogs[0]; // Logs are ordered by event_time DESC
      const hasOpenWait = shiftIncidents.some(i => i.incident_type === 'espera' && i.status === 'open');
      const hasOpenBreakdown = shiftIncidents.some(i => i.incident_type === 'averia' && i.status === 'open');

      if (hasOpenBreakdown) currentStatus = 'EN AVERÍA';
      else if (hasOpenWait) currentStatus = 'EN ESPERA';
      else if (lastLog?.event_type === 'Inicio de actividad') currentStatus = 'EN ACTIVIDAD';
      else if (lastLog?.event_type === 'Fin de actividad') currentStatus = 'ACTIVIDAD FINALIZADA';

      return {
        ...shift,
        totalDurationMin,
        waitTime,
        breakdownTime,
        productiveTime,
        producedUnits,
        producedKg,
        laborCost: shiftLaborCost,
        auxiliaryCost: shiftAuxiliaryCost,
        totalCost,
        openIncidentsCount,
        currentStatus,
        debugMode
      };
    });

    console.log('--- [DEBUG] Top5Dashboard: Shift Metrics Calculated ---', {
      count: metrics.length,
      shifts: metrics.map(m => ({
        id: m.id,
        name: m.shift_name,
        status: m.currentStatus,
        mode: m.debugMode,
        total: formatDuration(m.totalDurationMin),
        productive: formatDuration(m.productiveTime),
        units: m.producedUnits,
        kg: m.producedKg,
        wait: formatDuration(m.waitTime),
        breakdown: formatDuration(m.breakdownTime),
        incidents: m.openIncidentsCount
      }))
    });

    return metrics;
  }, [activeShifts, logs, incidents, activities, assignments, formatMaterials, auxiliaries]);

  const globalMetrics = useMemo(() => {
    const totalProductive = shiftMetrics.reduce((acc, s) => acc + s.productiveTime, 0);
    const totalWait = shiftMetrics.reduce((acc, s) => acc + s.waitTime, 0);
    const totalBreakdown = shiftMetrics.reduce((acc, s) => acc + s.breakdownTime, 0);
    const totalUnits = shiftMetrics.reduce((acc, s) => acc + s.producedUnits, 0);
    const totalKg = shiftMetrics.reduce((acc, s) => acc + s.producedKg, 0);
    const totalCost = shiftMetrics.reduce((acc, s) => acc + s.totalCost, 0);
    const openIncidents = incidents.filter(i => i.status === 'open').length;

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

    console.log('--- [DEBUG] Top5Dashboard: Global Metrics Aggregated ---', {
      ...metrics,
      totalProductiveStr: formatDuration(totalProductive)
    });

    return metrics;
  }, [activeShifts, incidents, shiftMetrics]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Loader2 className="w-12 h-12 text-blue-500 animate-spin mb-4" />
        <p className="text-slate-500 font-bold uppercase tracking-widest animate-pulse">Cargando Panel TOP 5...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border-2 border-red-100 rounded-3xl p-12 text-center">
        <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-6" />
        <h3 className="text-2xl font-black text-red-900 uppercase tracking-tight mb-2">Error de Carga</h3>
        <p className="text-red-700 font-medium mb-8">{error}</p>
        <button 
          onClick={fetchData}
          className="px-8 py-3 bg-red-600 text-white rounded-xl font-bold uppercase tracking-widest hover:bg-red-700 transition-colors"
        >
          Reintentar
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-12">
      {/* Global Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-blue-50 rounded-3xl p-8 border border-blue-100 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center gap-4 mb-6">
            <div className="p-3 bg-blue-100 rounded-2xl text-blue-600">
              <Factory className="w-6 h-6" />
            </div>
            <span className="text-xs font-bold uppercase tracking-widest text-blue-600/80">Turnos Abiertos</span>
          </div>
          <p className="text-5xl font-black text-blue-700 leading-none tracking-tight">{globalMetrics.openShifts}</p>
        </div>

        <div className="bg-emerald-50 rounded-3xl p-8 border border-emerald-100 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center gap-4 mb-6">
            <div className="p-3 bg-emerald-100 rounded-2xl text-emerald-600">
              <Package className="w-6 h-6" />
            </div>
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-600/80">Unidades Producidas</span>
          </div>
          <p className="text-5xl font-black text-emerald-700 leading-none tracking-tight">{globalMetrics.totalUnits.toLocaleString()}</p>
        </div>

        <div className="bg-emerald-50 rounded-3xl p-8 border border-emerald-100 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center gap-4 mb-6">
            <div className="p-3 bg-emerald-100 rounded-2xl text-emerald-600">
              <Scale className="w-6 h-6" />
            </div>
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-600/80">Kilos Producidos</span>
          </div>
          <p className="text-5xl font-black text-emerald-700 leading-none tracking-tight">{globalMetrics.totalKg.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</p>
        </div>

        <div className="bg-orange-50 rounded-3xl p-8 border border-orange-100 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center gap-4 mb-6">
            <div className="p-3 bg-orange-100 rounded-2xl text-orange-600">
              <DollarSign className="w-6 h-6" />
            </div>
            <span className="text-xs font-bold uppercase tracking-widest text-orange-600/80">Coste Total</span>
          </div>
          <p className="text-5xl font-black text-orange-700 leading-none tracking-tight">{globalMetrics.totalCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}€</p>
        </div>

        <div className="bg-emerald-50 rounded-3xl p-8 border border-emerald-100 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center gap-4 mb-6">
            <div className="p-3 bg-emerald-100 rounded-2xl text-emerald-600">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-600/80">T. Productivo</span>
          </div>
          <p className="text-4xl font-black text-emerald-700 leading-none tracking-tight">{formatDuration(globalMetrics.totalProductive)}</p>
        </div>

        <div className="bg-orange-50 rounded-3xl p-8 border border-orange-100 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center gap-4 mb-6">
            <div className="p-3 bg-orange-100 rounded-2xl text-orange-600">
              <Clock className="w-6 h-6" />
            </div>
            <span className="text-xs font-bold uppercase tracking-widest text-orange-600/80">T. Espera</span>
          </div>
          <p className="text-4xl font-black text-orange-700 leading-none tracking-tight">{formatDuration(globalMetrics.totalWait)}</p>
        </div>

        <div className="bg-red-50 rounded-3xl p-8 border border-red-100 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center gap-4 mb-6">
            <div className="p-3 bg-red-100 rounded-2xl text-red-600">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <span className="text-xs font-bold uppercase tracking-widest text-red-600/80">T. Avería</span>
          </div>
          <p className="text-4xl font-black text-red-700 leading-none tracking-tight">{formatDuration(globalMetrics.totalBreakdown)}</p>
        </div>

        <div className="bg-rose-50 rounded-3xl p-8 border border-rose-100 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center gap-4 mb-6">
            <div className="p-3 bg-rose-100 rounded-2xl text-rose-600">
              <AlertCircle className="w-6 h-6" />
            </div>
            <span className="text-xs font-bold uppercase tracking-widest text-rose-600/80">Incidencias Abiertas</span>
          </div>
          <p className="text-5xl font-black text-rose-700 leading-none tracking-tight">{globalMetrics.openIncidents}</p>
        </div>
      </div>

      {/* Active Shifts List */}
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <h3 className="text-2xl font-black uppercase tracking-tight text-slate-900 flex items-center gap-3">
            <Layers className="w-8 h-8 text-blue-600" />
            Estado de Planta (Turnos Activos)
          </h3>
          <button 
            onClick={fetchData}
            className="flex items-center gap-2 px-6 py-3 bg-white hover:bg-slate-50 text-slate-600 rounded-full border border-slate-200 transition-all text-xs font-bold uppercase tracking-widest shadow-sm hover:shadow"
          >
            <History className="w-4 h-4" />
            Actualizar
          </button>
        </div>

        {shiftMetrics.length > 0 ? (
          <div className="grid grid-cols-1 gap-6">
            {shiftMetrics.map((shift) => (
              <motion.div
                key={shift.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-3xl border border-slate-200 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden group/card"
              >
                <div className="p-8 flex flex-col xl:flex-row gap-8">
                  {/* Header Block */}
                  <div className="flex items-start gap-6 xl:w-1/4 xl:border-r border-slate-100 xl:pr-8">
                    <div className={cn(
                      "w-20 h-20 rounded-3xl flex flex-col items-center justify-center text-white shadow-lg shrink-0",
                      shift.currentStatus === 'EN ACTIVIDAD' ? "bg-emerald-500 shadow-emerald-500/30" :
                      shift.currentStatus === 'EN ESPERA' ? "bg-orange-500 shadow-orange-500/30" :
                      shift.currentStatus === 'EN AVERÍA' ? "bg-red-500 shadow-red-500/30" :
                      "bg-slate-400 shadow-slate-400/30"
                    )}>
                      <p className="text-[10px] font-black uppercase tracking-widest opacity-80 mb-1">Línea</p>
                      <p className="text-3xl font-black leading-none">{shift.line?.code || '??'}</p>
                    </div>
                    <div>
                      <h4 className="text-2xl font-black text-slate-900 tracking-tight leading-none mb-3">
                        {shift.shift_name}
                      </h4>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">
                        {new Date(shift.shift_date).toLocaleDateString()} • {shift.line?.name}
                      </p>
                      <span className={cn(
                        "px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-widest inline-flex items-center gap-2",
                        shift.currentStatus === 'EN ACTIVIDAD' ? "bg-emerald-100 text-emerald-700" :
                        shift.currentStatus === 'EN ESPERA' ? "bg-orange-100 text-orange-700" :
                        shift.currentStatus === 'EN AVERÍA' ? "bg-red-100 text-red-700 animate-pulse" :
                        "bg-slate-100 text-slate-500"
                      )}>
                        {shift.currentStatus === 'EN ACTIVIDAD' && <Play className="w-3 h-3" />}
                        {shift.currentStatus === 'EN ESPERA' && <Pause className="w-3 h-3" />}
                        {shift.currentStatus === 'EN AVERÍA' && <AlertTriangle className="w-3 h-3" />}
                        {shift.currentStatus}
                      </span>
                    </div>
                  </div>

                  {/* Main Metrics Block */}
                  <div className="flex-1 grid grid-cols-2 md:grid-cols-4 gap-6 xl:border-r border-slate-100 xl:pr-8">
                    <div className="bg-emerald-50 rounded-2xl p-5 border border-emerald-100">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-600/80 mb-2">Unidades</p>
                      <p className="text-3xl font-black text-emerald-700 tracking-tight">{shift.producedUnits.toLocaleString()}</p>
                    </div>
                    <div className="bg-emerald-50 rounded-2xl p-5 border border-emerald-100">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-600/80 mb-2">T. Productivo</p>
                      <p className="text-3xl font-black text-emerald-700 tracking-tight">{formatDuration(shift.productiveTime)}</p>
                    </div>
                    <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-2">Kilos</p>
                      <p className="text-2xl font-black text-slate-700 tracking-tight">{shift.producedKg.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</p>
                    </div>
                    <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-2">T. Total</p>
                      <p className="text-2xl font-black text-slate-700 tracking-tight">{formatDuration(shift.totalDurationMin)}</p>
                    </div>
                  </div>

                  {/* Status/Incidents & Action Block */}
                  <div className="xl:w-1/4 flex flex-col justify-between gap-6">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-orange-50 p-3 rounded-xl border border-orange-100">
                        <p className="text-[9px] font-bold uppercase tracking-widest text-orange-600 mb-1">Espera</p>
                        <p className="text-lg font-black text-orange-700">{formatDuration(shift.waitTime)}</p>
                      </div>
                      <div className="bg-red-50 p-3 rounded-xl border border-red-100">
                        <p className="text-[9px] font-bold uppercase tracking-widest text-red-600 mb-1">Avería</p>
                        <p className="text-lg font-black text-red-700">{formatDuration(shift.breakdownTime)}</p>
                      </div>
                      <div className="bg-amber-50 p-3 rounded-xl border border-amber-100">
                        <p className="text-[9px] font-bold uppercase tracking-widest text-amber-600 mb-1">Coste Est.</p>
                        <p className="text-lg font-black text-amber-700">{shift.totalCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}€</p>
                      </div>
                      <div className="bg-rose-50 p-3 rounded-xl border border-rose-100">
                        <p className="text-[9px] font-bold uppercase tracking-widest text-rose-600 mb-1">Incidencias</p>
                        <p className="text-lg font-black text-rose-700">{shift.openIncidentsCount} Abiertas</p>
                      </div>
                    </div>
                    
                    <button 
                      onClick={() => onShiftSelect?.(shift.id)}
                      className="w-full flex items-center justify-center gap-2 px-6 py-4 bg-slate-900 hover:bg-blue-600 text-white rounded-full transition-all font-bold uppercase tracking-widest text-xs group"
                    >
                      Ver Detalle
                      <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="py-24 bg-white rounded-3xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-400">
            <Factory className="w-16 h-16 mb-4 opacity-10" />
            <p className="font-bold uppercase tracking-widest text-sm">No hay turnos activos en este momento</p>
          </div>
        )}
      </div>
    </div>
  );
}
