import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'motion/react';
import { 
  Clock, 
  Activity, 
  AlertCircle, 
  Settings, 
  ArrowUpRight, 
  ArrowDownRight, 
  BarChart3, 
  PieChart as PieChartIcon,
  TrendingUp,
  Factory,
  Loader2,
  RefreshCw,
  History,
  Calendar,
  Filter,
  ChevronDown,
  Box,
  Layers,
  CheckCircle2,
  XCircle,
  DollarSign
} from 'lucide-react';
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend,
  LineChart,
  Line as RechartsLine,
  AreaChart,
  Area
} from 'recharts';
import { ProductionService } from '@/src/services/productionService';
import { MasterDataService } from '@/src/services/masterDataService';
import { CostService } from '@/src/services/costService';
import { Shift, Incident, ShiftLog, Line, Format, LevelConfig, ShiftActivity, WorkerAssignment, FormatMaterial, Auxiliary, Worker } from '@/src/types';
import { cn } from '@/src/lib/utils';

interface Top60DashboardProps {
  level: LevelConfig;
  onShiftSelect?: (shiftId: string) => void;
}

type TimeRange = 'today' | 'yesterday' | 'last7days' | 'last30days' | 'all';
type ShiftStatusFilter = 'all' | 'open' | 'closed';

export default function Top60Dashboard({ level, onShiftSelect }: Top60DashboardProps) {
  // Filters
  const [timeRange, setTimeRange] = useState<TimeRange>('today');
  const [selectedLineId, setSelectedLineId] = useState<string>('all');
  const [selectedFormatId, setSelectedFormatId] = useState<string>('all');
  const [shiftStatus, setShiftStatus] = useState<ShiftStatusFilter>('all');

  // Data
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [allShifts, setAllShifts] = useState<Shift[]>([]);
  const [allIncidents, setAllIncidents] = useState<Incident[]>([]);
  const [allLogs, setAllLogs] = useState<ShiftLog[]>([]);
  const [allActivities, setAllActivities] = useState<ShiftActivity[]>([]);
  const [assignments, setAssignments] = useState<WorkerAssignment[]>([]);
  const [formatMaterials, setFormatMaterials] = useState<FormatMaterial[]>([]);
  const [auxiliaries, setAuxiliaries] = useState<Auxiliary[]>([]);
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [lines, setLines] = useState<Line[]>([]);
  const [formats, setFormats] = useState<Format[]>([]);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const [shifts, incidents, logs, activities, linesData, formatsData, assignmentsData, materialsData, auxiliariesData, workersData] = await Promise.all([
        ProductionService.getShifts(),
        ProductionService.getAllIncidents(),
        ProductionService.getAllShiftLogs(),
        ProductionService.getAllShiftActivities(),
        MasterDataService.getLines(),
        MasterDataService.getFormats(),
        ProductionService.getAllWorkerAssignments(),
        MasterDataService.getFormatMaterials(),
        MasterDataService.getAuxiliaries(),
        MasterDataService.getWorkers()
      ]);

      setAllShifts(shifts);
      setAllIncidents(incidents);
      setAllLogs(logs);
      setAllActivities(activities);
      setLines(linesData);
      setFormats(formatsData);
      setAssignments(assignmentsData);
      setFormatMaterials(materialsData);
      setAuxiliaries(auxiliariesData);
      setWorkers(workersData);
      setLastRefresh(new Date());
      
      console.log('--- [DEBUG] TOP 60 RECONSTRUCTED: Datos cargados ---', {
        shifts: shifts.length,
        incidents: incidents.length,
        logs: logs.length,
        activities: activities.length,
        lines: linesData.length,
        formats: formatsData.length,
        assignments: assignmentsData.length,
        materials: materialsData.length,
        auxiliaries: auxiliariesData.length,
        workers: workersData.length
      });
    } catch (err: any) {
      console.error('--- [DEBUG] TOP 60: Error al cargar datos ---', err);
      setError(err.message || 'Error al cargar los datos del dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Filtered Data
  const filteredData = useMemo(() => {
    const now = new Date();
    let startDate: Date | null = null;

    if (timeRange === 'today') {
      startDate = new Date(now.setHours(0, 0, 0, 0));
    } else if (timeRange === 'yesterday') {
      startDate = new Date(now.setDate(now.getDate() - 1));
      startDate.setHours(0, 0, 0, 0);
      const endDate = new Date(startDate);
      endDate.setHours(23, 59, 59, 999);
      // Special handling for yesterday if needed, but usually we just want the start
    } else if (timeRange === 'last7days') {
      startDate = new Date(now.setDate(now.getDate() - 7));
    } else if (timeRange === 'last30days') {
      startDate = new Date(now.setDate(now.getDate() - 30));
    }

    const shifts = allShifts.filter(s => {
      const shiftDate = new Date(s.shift_date);
      
      // Time range filter
      if (startDate && shiftDate < startDate) return false;
      if (timeRange === 'yesterday') {
        const endDate = new Date(startDate!);
        endDate.setHours(23, 59, 59, 999);
        if (shiftDate > endDate) return false;
      }

      // Line filter
      if (selectedLineId !== 'all' && s.line_id !== selectedLineId) return false;

      // Status filter
      if (shiftStatus === 'open' && s.status !== 'active') return false;
      if (shiftStatus === 'closed' && s.status === 'active') return false;

      return true;
    });

    const shiftIds = new Set(shifts.map(s => s.id));

    const incidents = allIncidents.filter(i => shiftIds.has(i.shift_id));
    const logs = allLogs.filter(l => shiftIds.has(l.shift_id));
    const activities = allActivities.filter(a => shiftIds.has(a.shift_id));

    // Further filter logs, incidents and activities by format if selected
    // Note: incidents and logs might have format_id
    const finalIncidents = selectedFormatId === 'all' 
      ? incidents 
      : incidents.filter(i => i.format_id === selectedFormatId);
    
    const finalLogs = selectedFormatId === 'all'
      ? logs
      : logs.filter(l => l.format_id === selectedFormatId);

    const finalActivities = selectedFormatId === 'all'
      ? activities
      : activities.filter(a => a.format_id === selectedFormatId);

    console.log('--- [DEBUG] TOP 60: Filtros aplicados ---', {
      timeRange,
      selectedLineId,
      selectedFormatId,
      shiftStatus,
      filteredShifts: shifts.length,
      filteredIncidents: finalIncidents.length,
      filteredLogs: finalLogs.length,
      filteredActivities: finalActivities.length
    });

    return { shifts, incidents: finalIncidents, logs: finalLogs, activities: finalActivities };
  }, [allShifts, allIncidents, allLogs, allActivities, timeRange, selectedLineId, selectedFormatId, shiftStatus]);

  // Aggregated Metrics
  const metrics = useMemo(() => {
    const { shifts, incidents, logs, activities } = filteredData;
    
    let totalTimeMin = 0;
    let totalWaitMin = 0;
    let totalBreakdownMin = 0;
    let totalUnits = 0;
    let totalKg = 0;
    let totalLaborCost = 0;
    let totalAuxiliaryCost = 0;
    
    const now = Date.now();

    // Production and Cost metrics
    activities.forEach(activity => {
      totalUnits += activity.produced_units || 0;
      totalKg += activity.produced_kg || 0;

      // Calculate costs for this activity
      const activityAssignments = assignments.filter(as => as.shift_id === activity.shift_id);
      const activityCosts = CostService.calculateActivityCosts(
        activity,
        activityAssignments,
        formatMaterials,
        auxiliaries
      );

      totalLaborCost += activityCosts.laborCost;
      totalAuxiliaryCost += activityCosts.auxiliaryCost;
    });

    const totalCost = totalLaborCost + totalAuxiliaryCost;

    // 1. Tiempo total agregado
    shifts.forEach(shift => {
      // A. Inicio efectivo
      let start = shift.started_at ? new Date(shift.started_at).getTime() : null;
      if (!start || isNaN(start)) {
        const logsForShift = logs.filter(l => l.shift_id === shift.id);
        const firstActivityLog = logsForShift
          .filter(l => l.event_type === 'inicio_actividad')
          .sort((a, b) => new Date(a.event_time).getTime() - new Date(b.event_time).getTime())[0];
        if (firstActivityLog) {
          start = new Date(firstActivityLog.event_time).getTime();
        }
      }

      // B. Fin efectivo
      let end: number | null = null;
      if (shift.status !== 'active' && shift.ended_at) {
        end = new Date(shift.ended_at).getTime();
      } else {
        end = now;
      }

      // C. Tiempo total del turno
      let totalTurnoMin = 0;
      if (start && !isNaN(start) && end && !isNaN(end)) {
        totalTurnoMin = Math.max(0, (end - start) / (1000 * 60));
      }

      // D & E. Espera y Avería
      let waitTurnoMin = 0;
      let breakdownTurnoMin = 0;
      incidents.filter(i => i.shift_id === shift.id).forEach(incident => {
        const iStart = new Date(incident.started_at).getTime();
        let iEnd = incident.ended_at ? new Date(incident.ended_at).getTime() : now;
        if (shift.status !== 'active' && shift.ended_at) {
          const shiftEnd = new Date(shift.ended_at).getTime();
          if (iEnd > shiftEnd) iEnd = shiftEnd;
        }
        const duration = Math.max(0, (iEnd - iStart) / (1000 * 60));
        if (incident.incident_type === 'espera') waitTurnoMin += duration;
        else if (incident.incident_type === 'averia') breakdownTurnoMin += duration;
      });

      // F. Tiempo productivo
      const productiveTurnoMin = Math.max(0, totalTurnoMin - waitTurnoMin - breakdownTurnoMin);

      // Agregación
      totalTimeMin += totalTurnoMin;
      totalWaitMin += waitTurnoMin;
      totalBreakdownMin += breakdownTurnoMin;

      console.log(`--- [DEBUG] TOP 60: Resumen turno ${shift.id} ---`, {
        start: start ? new Date(start).toISOString() : 'N/A',
        end: end ? new Date(end).toISOString() : 'N/A',
        totalTurnoMin,
        waitTurnoMin,
        breakdownTurnoMin,
        productiveTurnoMin
      });
    });

    // 2. Tiempo productivo agregado
    const totalProductiveMin = Math.max(0, totalTimeMin - totalWaitMin - totalBreakdownMin);
    const totalProductiveHours = totalProductiveMin / 60;
    
    // 3 & 4. Productividad U/H y KG/H
    const unitsPerHour = totalProductiveHours > 0 ? (totalUnits / totalProductiveHours) : 0;
    const kgPerHour = totalProductiveHours > 0 ? (totalKg / totalProductiveHours) : 0;

    // Debug logs
    console.log('--- [DEBUG] TOP 60: Cálculos finales agregados ---', {
      totalTimeMin,
      totalProductiveMin,
      totalWaitMin,
      totalBreakdownMin,
      totalUnits,
      totalKg,
      totalProductiveHours,
      unitsPerHour,
      kgPerHour
    });
    
    // Line Metrics
    const lineMetrics = lines.map(line => {
      const lineShifts = shifts.filter(s => s.line_id === line.id);
      const lineIncidents = incidents.filter(i => i.line_id === line.id);
      const lineActivities = activities.filter(a => {
        const shift = allShifts.find(s => s.id === a.shift_id);
        return shift && shift.line_id === line.id;
      });
      
      let lineTotal = 0;
      lineShifts.forEach(s => {
        let start = s.started_at ? new Date(s.started_at).getTime() : null;
        if (!start || isNaN(start)) {
          const logsForShift = logs.filter(l => l.shift_id === s.id);
          const firstActivityLog = logsForShift
            .filter(l => l.event_type === 'inicio_actividad')
            .sort((a, b) => new Date(a.event_time).getTime() - new Date(b.event_time).getTime())[0];
          if (firstActivityLog) start = new Date(firstActivityLog.event_time).getTime();
        }

        let end: number | null = null;
        if (s.status !== 'active' && s.ended_at) {
          end = new Date(s.ended_at).getTime();
        } else {
          end = now;
        }

        if (start && !isNaN(start) && end && !isNaN(end)) {
          lineTotal += Math.max(0, (end - start) / (1000 * 60));
        }
      });

      let lineWait = 0;
      let lineBreakdown = 0;
      lineIncidents.forEach(i => {
        const start = new Date(i.started_at).getTime();
        let end = i.ended_at ? new Date(i.ended_at).getTime() : now;
        const shift = allShifts.find(s => s.id === i.shift_id);
        if (shift && shift.status !== 'active' && shift.ended_at) {
          const shiftEnd = new Date(shift.ended_at).getTime();
          if (end > shiftEnd) end = shiftEnd;
        }
        const duration = Math.max(0, (end - start) / (1000 * 60));
        if (i.incident_type === 'espera') lineWait += duration;
        else if (i.incident_type === 'averia') lineBreakdown += duration;
      });

      let lineUnits = 0;
      let lineKg = 0;
      let lineLaborCost = 0;
      let lineAuxiliaryCost = 0;

      lineActivities.forEach(a => {
        lineUnits += a.produced_units || 0;
        lineKg += a.produced_kg || 0;

        const activityAssignments = assignments.filter(as => as.shift_id === a.shift_id);
        const activityCosts = CostService.calculateActivityCosts(
          a,
          activityAssignments,
          formatMaterials,
          auxiliaries
        );

        lineLaborCost += activityCosts.laborCost;
        lineAuxiliaryCost += activityCosts.auxiliaryCost;
      });

      const lineTotalCost = lineLaborCost + lineAuxiliaryCost;
      const lineProductiveMin = Math.max(0, lineTotal - lineWait - lineBreakdown);

      return {
        id: line.id,
        name: line.name,
        total: lineTotal,
        productive: lineProductiveMin,
        wait: lineWait,
        breakdown: lineBreakdown,
        incidentsCount: lineIncidents.length,
        units: lineUnits,
        kg: lineKg,
        laborCost: lineLaborCost,
        auxiliaryCost: lineAuxiliaryCost,
        totalCost: lineTotalCost,
        productivity: lineProductiveMin > 0 ? (lineUnits / (lineProductiveMin / 60)) : 0,
        costPerUnit: lineUnits > 0 ? (lineTotalCost / lineUnits) : 0
      };
    }).filter(m => m.total > 0 || m.incidentsCount > 0 || m.units > 0);

    // Format Metrics
    const formatMetrics = formats.map(format => {
      const formatIncidents = incidents.filter(i => i.format_id === format.id);
      const formatLogs = logs.filter(l => l.format_id === format.id);
      const formatActivities = activities.filter(a => a.format_id === format.id);
      
      let formatUnproductive = 0;
      formatIncidents.forEach(i => {
        const start = new Date(i.started_at).getTime();
        let end = i.ended_at ? new Date(i.ended_at).getTime() : now;
        const shift = allShifts.find(s => s.id === i.shift_id);
        if (shift && shift.status !== 'active' && shift.ended_at) {
          const shiftEnd = new Date(shift.ended_at).getTime();
          if (end > shiftEnd) end = shiftEnd;
        }
        formatUnproductive += Math.max(0, (end - start) / (1000 * 60));
      });

      let formatUnits = 0;
      let formatKg = 0;
      let formatLaborCost = 0;
      let formatAuxiliaryCost = 0;

      formatActivities.forEach(a => {
        formatUnits += a.produced_units || 0;
        formatKg += a.produced_kg || 0;

        const activityAssignments = assignments.filter(as => as.shift_id === a.shift_id);
        const activityCosts = CostService.calculateActivityCosts(
          a,
          activityAssignments,
          formatMaterials,
          auxiliaries
        );

        formatLaborCost += activityCosts.laborCost;
        formatAuxiliaryCost += activityCosts.auxiliaryCost;
      });

      const formatTotalCost = formatLaborCost + formatAuxiliaryCost;

      return {
        id: format.id,
        name: format.name,
        activities: formatLogs.length,
        unproductive: formatUnproductive,
        incidents: formatIncidents.length,
        units: formatUnits,
        kg: formatKg,
        totalCost: formatTotalCost,
        costPerUnit: formatUnits > 0 ? (formatTotalCost / formatUnits) : 0
      };
    }).filter(m => m.activities > 0 || m.incidents > 0 || m.units > 0);

    // Temporal Evolution (by day)
    const dailyData: Record<string, { date: string, productive: number, wait: number, breakdown: number, incidents: number, units: number, kg: number }> = {};
    
    shifts.forEach(s => {
      const dateKey = new Date(s.shift_date).toISOString().split('T')[0];
      if (!dailyData[dateKey]) {
        dailyData[dateKey] = { date: dateKey, productive: 0, wait: 0, breakdown: 0, incidents: 0, units: 0, kg: 0 };
      }
      
      let duration = 0;
      if (s.status === 'active') {
        const start = s.started_at ? new Date(s.started_at).getTime() : Date.now();
        duration = Math.max(0, (now - start) / (1000 * 60));
      } else if (s.started_at && s.ended_at) {
        const start = new Date(s.started_at).getTime();
        const end = new Date(s.ended_at).getTime();
        duration = Math.max(0, (end - start) / (1000 * 60));
      }
      
      // We'll distribute this duration later after subtracting incidents
      dailyData[dateKey].productive += duration;
    });

    incidents.forEach(i => {
      const dateKey = new Date(i.started_at).toISOString().split('T')[0];
      if (!dailyData[dateKey]) {
        dailyData[dateKey] = { date: dateKey, productive: 0, wait: 0, breakdown: 0, incidents: 0, units: 0, kg: 0 };
      }
      
      const start = new Date(i.started_at).getTime();
      let end = i.ended_at ? new Date(i.ended_at).getTime() : now;
      const shift = allShifts.find(s => s.id === i.shift_id);
      if (shift && shift.status !== 'active' && shift.ended_at) {
        const shiftEnd = new Date(shift.ended_at).getTime();
        if (end > shiftEnd) end = shiftEnd;
      }
      const duration = Math.max(0, (end - start) / (1000 * 60));
      
      if (i.incident_type === 'espera') dailyData[dateKey].wait += duration;
      else if (i.incident_type === 'averia') dailyData[dateKey].breakdown += duration;
      
      dailyData[dateKey].incidents += 1;
      // Subtract from productive (which was total duration initially)
      dailyData[dateKey].productive -= duration;
    });

    activities.forEach(a => {
      const dateKey = new Date(a.started_at).toISOString().split('T')[0];
      if (!dailyData[dateKey]) {
        dailyData[dateKey] = { date: dateKey, productive: 0, wait: 0, breakdown: 0, incidents: 0, units: 0, kg: 0 };
      }
      dailyData[dateKey].units += a.produced_units || 0;
      dailyData[dateKey].kg += a.produced_kg || 0;
    });

    const evolutionData = Object.values(dailyData).sort((a, b) => a.date.localeCompare(b.date));

    const res = {
      totalTimeMin,
      totalProductiveMin,
      totalWaitMin,
      totalBreakdownMin,
      totalUnits,
      totalKg,
      totalLaborCost,
      totalAuxiliaryCost,
      totalCost,
      unitsPerHour: totalProductiveHours > 0 ? (totalUnits / totalProductiveHours) : 0,
      kgPerHour: totalProductiveHours > 0 ? (totalKg / totalProductiveHours) : 0,
      costPerUnit: totalUnits > 0 ? (totalCost / totalUnits) : 0,
      totalIncidents: incidents.length,
      totalShifts: shifts.length,
      activeLines: new Set(shifts.map(s => s.line_id)).size,
      formatsWorked: new Set(logs.filter(l => l.format_id).map(l => l.format_id)).size,
      lineMetrics,
      formatMetrics,
      evolutionData
    };

    console.log('--- [DEBUG] TOP 60: Métricas agregadas ---', res);
    return res;
  }, [filteredData, allShifts, lines, formats, assignments, formatMaterials, auxiliaries]);

  // Chart Datasets
  const timeDistributionData = useMemo(() => [
    { name: 'Productivo', value: Math.round(metrics.totalProductiveMin), color: '#10b981' },
    { name: 'Espera', value: Math.round(metrics.totalWaitMin), color: '#f59e0b' },
    { name: 'Avería', value: Math.round(metrics.totalBreakdownMin), color: '#ef4444' },
  ].filter(d => d.value > 0), [metrics]);

  const lineComparisonData = useMemo(() => 
    metrics.lineMetrics
      .sort((a, b) => b.units - a.units)
      .slice(0, 10)
      .map(m => ({
        name: m.name,
        units: m.units,
        kg: Math.round(m.kg),
        productivity: Math.round(m.productivity)
      })), [metrics]);

  const formatComparisonData = useMemo(() => 
    metrics.formatMetrics
      .sort((a, b) => b.units - a.units)
      .slice(0, 10)
      .map(m => ({
        name: m.name,
        units: m.units,
        kg: Math.round(m.kg)
      })), [metrics]);

  const rankings = useMemo(() => {
    const sortedByProductivity = [...metrics.lineMetrics].sort((a, b) => b.units - a.units);
    const sortedByBreakdown = [...metrics.lineMetrics].sort((a, b) => b.breakdown - a.breakdown);
    const sortedFormatsByActivity = [...metrics.formatMetrics].sort((a, b) => b.units - a.units);
    const sortedFormatsByUnproductive = [...metrics.formatMetrics].sort((a, b) => b.unproductive - a.unproductive);

    return {
      mostProductiveLine: sortedByProductivity[0] || null,
      mostBreakdownLine: sortedByBreakdown[0] || null,
      mostWorkedFormat: sortedFormatsByActivity[0] || null,
      mostUnproductiveFormat: sortedFormatsByUnproductive[0] || null
    };
  }, [metrics]);

  if (loading && allShifts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Loader2 className="w-12 h-12 text-orange-500 animate-spin mb-4" />
        <p className="text-slate-500 font-bold uppercase tracking-widest animate-pulse">Cargando Dashboard Ejecutivo...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-3xl p-8 text-center">
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
        <h3 className="text-lg font-black text-red-800 uppercase mb-2">Error de Carga</h3>
        <p className="text-red-600 mb-6">{error}</p>
        <button onClick={fetchData} className="px-6 py-3 bg-red-600 text-white rounded-xl font-bold uppercase tracking-widest hover:bg-red-700 transition-colors">
          Reintentar
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      {/* 1. Header & Filters */}
      <div className="flex flex-col gap-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3">
              <TrendingUp className="w-10 h-10 text-orange-600" />
              TOP 60 <span className="text-slate-400 font-medium ml-2">Executive Dashboard</span>
            </h2>
            <p className="text-slate-500 font-medium text-lg mt-1">Análisis agregado y métricas de rendimiento industrial</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Sincronizado</p>
              <p className="text-sm font-bold text-slate-700">{lastRefresh.toLocaleTimeString()}</p>
            </div>
            <button 
              onClick={fetchData}
              disabled={loading}
              className="p-3.5 bg-white hover:bg-slate-50 text-slate-600 rounded-2xl border border-slate-200 shadow-sm transition-all disabled:opacity-50"
            >
              <RefreshCw className={cn("w-5 h-5", loading && "animate-spin")} />
            </button>
          </div>
        </div>

        {/* Filters Bar */}
        <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-sm flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-3 bg-slate-50 px-4 py-2 rounded-2xl border border-slate-100">
            <Calendar className="w-5 h-5 text-slate-400" />
            <select 
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value as TimeRange)}
              className="bg-transparent border-none p-0 text-sm font-bold text-slate-700 focus:ring-0 cursor-pointer"
            >
              <option value="today">Hoy</option>
              <option value="yesterday">Ayer</option>
              <option value="last7days">Últimos 7 días</option>
              <option value="last30days">Últimos 30 días</option>
              <option value="all">Todo el histórico</option>
            </select>
          </div>

          <div className="flex items-center gap-3 bg-slate-50 px-4 py-2 rounded-2xl border border-slate-100">
            <Factory className="w-5 h-5 text-slate-400" />
            <select 
              value={selectedLineId}
              onChange={(e) => setSelectedLineId(e.target.value)}
              className="bg-transparent border-none p-0 text-sm font-bold text-slate-700 focus:ring-0 cursor-pointer"
            >
              <option value="all">Todas las Líneas</option>
              {lines.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </div>

          <div className="flex items-center gap-3 bg-slate-50 px-4 py-2 rounded-2xl border border-slate-100">
            <Layers className="w-5 h-5 text-slate-400" />
            <select 
              value={selectedFormatId}
              onChange={(e) => setSelectedFormatId(e.target.value)}
              className="bg-transparent border-none p-0 text-sm font-bold text-slate-700 focus:ring-0 cursor-pointer"
            >
              <option value="all">Todos los Formatos</option>
              {formats.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </div>

          <div className="flex items-center gap-3 bg-slate-50 px-4 py-2 rounded-2xl border border-slate-100">
            <Activity className="w-5 h-5 text-slate-400" />
            <select 
              value={shiftStatus}
              onChange={(e) => setShiftStatus(e.target.value as ShiftStatusFilter)}
              className="bg-transparent border-none p-0 text-sm font-bold text-slate-700 focus:ring-0 cursor-pointer"
            >
              <option value="all">Todos los Turnos</option>
              <option value="open">Solo Abiertos</option>
              <option value="closed">Solo Cerrados</option>
            </select>
          </div>
        </div>
      </div>

      {/* 2. KPIs Grid - Operational */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4">
        <KPICard title="Tiempo Total" value={`${Math.round(metrics.totalTimeMin)}m`} icon={<History />} color="slate" />
        <KPICard title="Productivo" value={`${Math.round(metrics.totalProductiveMin)}m`} icon={<TrendingUp />} color="emerald" percentage={metrics.totalTimeMin > 0 ? Math.round((metrics.totalProductiveMin / metrics.totalTimeMin) * 100) : 0} />
        <KPICard title="Espera" value={`${Math.round(metrics.totalWaitMin)}m`} icon={<Clock />} color="amber" percentage={metrics.totalTimeMin > 0 ? Math.round((metrics.totalWaitMin / metrics.totalTimeMin) * 100) : 0} />
        <KPICard title="Avería" value={`${Math.round(metrics.totalBreakdownMin)}m`} icon={<AlertCircle />} color="red" percentage={metrics.totalTimeMin > 0 ? Math.round((metrics.totalBreakdownMin / metrics.totalTimeMin) * 100) : 0} />
        <KPICard title="Incidencias" value={metrics.totalIncidents.toString()} icon={<Activity />} color="red" subtitle="Totales" />
        <KPICard title="Turnos" value={metrics.totalShifts.toString()} icon={<Layers />} color="blue" subtitle="Procesados" />
        <KPICard title="Líneas" value={metrics.activeLines.toString()} icon={<Factory />} color="blue" subtitle="Con actividad" />
        <KPICard title="Formatos" value={metrics.formatsWorked.toString()} icon={<Box />} color="blue" subtitle="Trabajados" />
      </div>

      {/* 2.1 KPIs Grid - Production */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 mt-4">
        <KPICard title="Unidades Producidas" value={metrics.totalUnits.toLocaleString()} icon={<Box />} color="emerald" subtitle="Total acumulado" />
        <KPICard title="Kilos Producidos" value={`${metrics.totalKg.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} kg`} icon={<Activity />} color="emerald" subtitle="Total acumulado" />
        <KPICard title="Productividad (U/h)" value={Math.round(metrics.unitsPerHour).toLocaleString()} icon={<TrendingUp />} color="blue" subtitle="Unidades por hora" />
        <KPICard title="Productividad (Kg/h)" value={Math.round(metrics.kgPerHour).toLocaleString()} icon={<Activity />} color="blue" subtitle="Kilos por hora" />
        <KPICard title="Coste Total" value={`${metrics.totalCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`} icon={<DollarSign />} color="amber" subtitle="Mano de obra + Auxiliares" />
        <KPICard title="Coste por Unidad" value={`${metrics.costPerUnit.toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })} €/ud`} icon={<TrendingUp />} color="amber" subtitle="Media global" />
      </div>

      {/* 3. Main Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Time Distribution Donut */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8 flex flex-col">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-8 flex items-center gap-2">
            <PieChartIcon className="w-5 h-5 text-orange-500" />
            Distribución de Tiempo
          </h3>
          <div className="flex-grow h-[350px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={timeDistributionData} cx="50%" cy="50%" innerRadius={80} outerRadius={120} paddingAngle={8} dataKey="value" animationDuration={1500}>
                  {timeDistributionData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)' }} />
                <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: '12px', fontWeight: 600 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Line Comparison Bar Chart */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8 lg:col-span-2 flex flex-col">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-8 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-blue-500" />
            Producción por Línea (Unidades)
          </h3>
          <div className="flex-grow h-[350px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.lineMetrics} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fontWeight: 700, fill: '#64748b' }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fontWeight: 700, fill: '#64748b' }} dx={-10} />
                <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)' }} />
                <Legend verticalAlign="top" align="right" iconType="circle" wrapperStyle={{ fontSize: '12px', fontWeight: 600, paddingBottom: '20px' }} />
                <Bar dataKey="units" name="Unidades" fill="#10b981" radius={[8, 8, 0, 0]} barSize={30} />
                <Bar dataKey="kg" name="Kilos" fill="#3b82f6" radius={[8, 8, 0, 0]} barSize={30} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 4. Secondary Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Format Activity Chart */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8 flex flex-col">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-8 flex items-center gap-2">
            <Box className="w-5 h-5 text-indigo-500" />
            Producción por Formato (Unidades)
          </h3>
          <div className="flex-grow h-[350px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.formatMetrics} layout="vertical" margin={{ left: 40 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 11, fontWeight: 700, fill: '#64748b' }} width={120} dx={-10} />
                <Tooltip contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)' }} />
                <Bar dataKey="units" name="Unidades" fill="#6366f1" radius={[0, 8, 8, 0]} barSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Temporal Evolution Area Chart */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8 flex flex-col">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-8 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-emerald-500" />
            Evolución de Producción Diaria (Unidades)
          </h3>
          <div className="flex-grow h-[350px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={metrics.evolutionData}>
                <defs>
                  <linearGradient id="colorUnits" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 11, fontWeight: 700, fill: '#64748b' }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fontWeight: 700, fill: '#64748b' }} dx={-10} />
                <Tooltip contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)' }} />
                <Area type="monotone" dataKey="units" name="Unidades" stroke="#10b981" fillOpacity={1} fill="url(#colorUnits)" strokeWidth={4} activeDot={{ r: 8, strokeWidth: 0 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 5. Executive Highlights Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <HighlightCard 
          title="Línea Más Productiva" 
          name={rankings.mostProductiveLine?.name || 'N/A'} 
          value={rankings.mostProductiveLine ? `${rankings.mostProductiveLine.units.toLocaleString()} uds` : '-'} 
          icon={<TrendingUp />} 
          color="emerald" 
        />
        <HighlightCard 
          title="Línea Crítica (Averías)" 
          name={rankings.mostBreakdownLine?.name || 'N/A'} 
          value={rankings.mostBreakdownLine ? `${Math.round(rankings.mostBreakdownLine.breakdown)}m` : '-'} 
          icon={<AlertCircle />} 
          color="red" 
        />
        <HighlightCard 
          title="Formato Más Producido" 
          name={rankings.mostWorkedFormat?.name || 'N/A'} 
          value={rankings.mostWorkedFormat ? `${rankings.mostWorkedFormat.units.toLocaleString()} uds` : '-'} 
          icon={<Box />} 
          color="blue" 
        />
        <HighlightCard 
          title="Formato Ineficiente" 
          name={rankings.mostUnproductiveFormat?.name || 'N/A'} 
          value={rankings.mostUnproductiveFormat ? `${Math.round(rankings.mostUnproductiveFormat.unproductive)}m` : '-'} 
          icon={<XCircle />} 
          color="amber" 
        />
      </div>
    </div>
  );
}

interface KPICardProps {
  title: string;
  value: string;
  icon: React.ReactNode;
  color: 'emerald' | 'amber' | 'red' | 'blue' | 'slate';
  percentage?: number;
  subtitle?: string;
}

function KPICard({ title, value, icon, color, percentage, subtitle }: KPICardProps) {
  const colors = {
    emerald: 'bg-emerald-50 border-emerald-100 text-emerald-900',
    amber: 'bg-orange-50 border-orange-100 text-orange-900',
    red: 'bg-red-50 border-red-100 text-red-900',
    blue: 'bg-blue-50 border-blue-100 text-blue-900',
    slate: 'bg-slate-50 border-slate-100 text-slate-900',
  };

  const iconColors = {
    emerald: 'text-emerald-600 bg-emerald-100',
    amber: 'text-orange-600 bg-orange-100',
    red: 'text-red-600 bg-red-100',
    blue: 'text-blue-600 bg-blue-100',
    slate: 'text-slate-600 bg-slate-100',
  };

  return (
    <motion.div whileHover={{ y: -5 }} className={cn("p-6 rounded-3xl border shadow-sm flex flex-col justify-between h-full transition-all duration-200", colors[color])}>
      <div className="flex items-start justify-between mb-6">
        <div className={cn("p-3 rounded-2xl shadow-sm", iconColors[color])}>
          {React.cloneElement(icon as React.ReactElement, { className: "w-6 h-6" })}
        </div>
        {percentage !== undefined && (
          <div className={cn("flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-bold shadow-sm", iconColors[color])}>
            {percentage > 50 ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
            {percentage}%
          </div>
        )}
      </div>
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider opacity-70 mb-2">{title}</h3>
        <p className="text-3xl font-black tracking-tight">{value}</p>
        {subtitle && <p className="text-xs font-medium opacity-60 mt-2">{subtitle}</p>}
      </div>
    </motion.div>
  );
}

interface HighlightCardProps {
  title: string;
  name: string;
  value: string;
  icon: React.ReactNode;
  color: 'emerald' | 'red' | 'blue' | 'amber';
}

function HighlightCard({ title, name, value, icon, color }: HighlightCardProps) {
  const variants = {
    emerald: 'bg-gradient-to-br from-emerald-500 to-emerald-700 shadow-emerald-200',
    red: 'bg-gradient-to-br from-red-500 to-red-700 shadow-red-200',
    blue: 'bg-gradient-to-br from-blue-500 to-blue-700 shadow-blue-200',
    amber: 'bg-gradient-to-br from-orange-400 to-orange-600 shadow-orange-200',
  };

  return (
    <motion.div whileHover={{ scale: 1.02 }} className={cn("rounded-3xl p-8 text-white relative overflow-hidden shadow-xl", variants[color])}>
      <div className="absolute -right-8 -bottom-8 opacity-20">
        {React.cloneElement(icon as React.ReactElement, { className: "w-40 h-40" })}
      </div>
      <div className="relative z-10">
        <p className="text-xs font-bold uppercase tracking-wider opacity-80 mb-3">{title}</p>
        <h4 className="text-3xl font-black mb-6 tracking-tight leading-tight">{name}</h4>
        <div className="flex items-center gap-4 mt-auto">
          <div className="px-5 py-3 bg-white/20 rounded-2xl backdrop-blur-md border border-white/20">
            <p className="text-[10px] font-bold uppercase tracking-wider opacity-80 mb-1">Métrica Clave</p>
            <p className="text-xl font-black">{value}</p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
