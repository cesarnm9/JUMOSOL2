import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  Users, 
  Calendar, 
  Clock, 
  Layers, 
  Loader2, 
  AlertCircle, 
  CheckCircle2,
  X,
  UserPlus,
  Trash2,
  ChevronRight,
  Play,
  Square,
  Pause,
  Power,
  AlertTriangle,
  Package,
  Hash,
  FileText,
  History,
  MessageSquare,
  BarChart3
} from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { Shift, WorkerAssignment, Worker, Line, LevelConfig, ShiftLog, Lot, Format, Incident, IncidentCause, ShiftActivity, FormatMaterial, Auxiliary } from '@/src/types';
import { ProductionService } from '@/src/services/productionService';
import { MasterDataService } from '@/src/services/masterDataService';
import { CostService } from '@/src/services/costService';

interface ProductionDashboardProps {
  level: LevelConfig;
  initialShiftId?: string | null;
}

type ModalTab = 'personal' | 'diario' | 'incidencias' | 'produccion';

export default function ProductionDashboard({ level, initialShiftId }: ProductionDashboardProps) {
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [lines, setLines] = useState<Line[]>([]);
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [formats, setFormats] = useState<Format[]>([]);
  const [lots, setLots] = useState<Lot[]>([]);
  const [formatMaterials, setFormatMaterials] = useState<FormatMaterial[]>([]);
  const [auxiliaries, setAuxiliaries] = useState<Auxiliary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshingLines, setIsRefreshingLines] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lineError, setLineError] = useState<string | null>(null);

  // Modal states
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<ModalTab>('personal');
  const [isShiftModalOpen, setIsShiftModalOpen] = useState(false);
  const [selectedShift, setSelectedShift] = useState<Shift | null>(null);

  // Assignments state
  const [currentAssignments, setCurrentAssignments] = useState<WorkerAssignment[]>([]);
  const [isLoadingAssignments, setIsLoadingAssignments] = useState(false);

  // Logs state
  const [currentLogs, setCurrentLogs] = useState<ShiftLog[]>([]);
  const [isLoadingLogs, setIsLoadingLogs] = useState(false);
  const [currentIncidents, setCurrentIncidents] = useState<Incident[]>([]);
  const [isLoadingIncidents, setIsLoadingIncidents] = useState(false);
  const [currentActivities, setCurrentActivities] = useState<ShiftActivity[]>([]);
  const [isLoadingActivities, setIsLoadingActivities] = useState(false);
  const [incidentCauses, setIncidentCauses] = useState<IncidentCause[]>([]);
  const [isLoadingCauses, setIsLoadingCauses] = useState(false);
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [isCauseModalOpen, setIsCauseModalOpen] = useState(false);
  const [isCloseIncidentModalOpen, setIsCloseIncidentModalOpen] = useState(false);
  const [isCloseShiftModalOpen, setIsCloseShiftModalOpen] = useState(false);
  const [openIncidentsToClose, setOpenIncidentsToClose] = useState<Incident[]>([]);
  const [incidentNotes, setIncidentNotes] = useState('');
  const [isRegisteringEvent, setIsRegisteringEvent] = useState(false);
  const [selectedEventType, setSelectedEventType] = useState<string | null>(null);
  const [isFinActividadModalOpen, setIsFinActividadModalOpen] = useState(false);
  const [isProductionDataModalOpen, setIsProductionDataModalOpen] = useState(false);
  const [activityToClose, setActivityToClose] = useState<{ log: ShiftLog, activity?: ShiftActivity } | null>(null);
  const [openActivities, setOpenActivities] = useState<ShiftLog[]>([]);

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      console.log('--- [DEBUG] fetchShifts START ---');
      const s = await ProductionService.getShifts();
      console.log('--- [DEBUG] fetchShifts SUCCESS ---', s);
      setShifts(s);

      console.log('--- [DEBUG] fetchLines START ---');
      const l = await MasterDataService.getLines();
      console.log('--- [DEBUG] fetchLines SUCCESS ---', l);
      const activeLines = l.filter(line => line.is_active !== false);
      setLines(activeLines);

      console.log('--- [DEBUG] fetchWorkers START ---');
      const w = await MasterDataService.getWorkers();
      console.log('--- [DEBUG] fetchWorkers SUCCESS ---', w);
      setWorkers(w.filter(worker => worker.is_active !== false));

      console.log('--- [DEBUG] fetchFormats START ---');
      const f = await MasterDataService.getFormats();
      console.log('--- [DEBUG] fetchFormats SUCCESS ---', f);
      setFormats(f.filter(format => format.is_active !== false));

      console.log('--- [DEBUG] fetchLots START ---');
      const lo = await MasterDataService.getLots();
      console.log('--- [DEBUG] fetchLots SUCCESS ---', lo);
      setLots(lo.filter(lot => lot.is_active !== false));

      console.log('--- [DEBUG] fetchFormatMaterials START ---');
      const fm = await MasterDataService.getFormatMaterials();
      console.log('--- [DEBUG] fetchFormatMaterials SUCCESS ---', fm.length);
      setFormatMaterials(fm);

      console.log('--- [DEBUG] fetchAuxiliaries START ---');
      const aux = await MasterDataService.getAuxiliaries();
      console.log('--- [DEBUG] fetchAuxiliaries SUCCESS ---', aux.length);
      setAuxiliaries(aux);

    } catch (err) {
      console.error('--- [DEBUG] fetchInitialData ERROR ---', err);
      setError('Error al cargar datos de producción. Por favor, recarga la página.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenShiftModal = async () => {
    setIsShiftModalOpen(true);
    setIsRefreshingLines(true);
    setLineError(null);
    try {
      console.log('--- [DEBUG] fetchLines (refresh) START ---');
      const l = await MasterDataService.getLines();
      console.log('--- [DEBUG] fetchLines (refresh) SUCCESS ---', l);
      const activeLines = l.filter(line => line.is_active !== false);
      setLines(activeLines);
    } catch (err) {
      console.error('--- [DEBUG] fetchLines (refresh) ERROR ---', err);
      setLineError('Error al cargar las líneas de producción.');
    } finally {
      setIsRefreshingLines(false);
    }
  };

  const handleCreateShift = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const lineId = formData.get('line_id') as string;
    const shiftDate = formData.get('shift_date') as string;
    const shiftName = formData.get('shift_name') as string;
    const processStage = formData.get('process_stage') as string;
    
    const payload = {
      shift_date: shiftDate,
      shift_name: shiftName,
      process_stage: processStage,
      line_id: lineId,
    };

    console.log('--- [DEBUG] createShift START ---');
    console.log('Payload:', payload);

    if (!lineId) {
      alert('Por favor, selecciona una línea de producción.');
      return;
    }

    try {
      const newShift = await ProductionService.createShift(payload);
      console.log('--- [DEBUG] createShift SUCCESS ---', newShift);
      
      // Refresh shifts list from Supabase
      console.log('--- [DEBUG] fetchShifts (after create) START ---');
      const updatedShifts = await ProductionService.getShifts();
      console.log('--- [DEBUG] fetchShifts (after create) SUCCESS ---', updatedShifts);
      setShifts(updatedShifts);
      
      setIsShiftModalOpen(false);
    } catch (err) {
      console.error('--- [DEBUG] createShift ERROR ---', err);
      alert('Error al crear el turno. Revisa la consola para más detalles.');
    }
  };

  const handleOpenDetail = async (shift: Shift) => {
    setSelectedShift(shift);
    setIsDetailModalOpen(true);
    setActiveTab('personal');
    loadAssignments(shift.id);
    loadLogs(shift.id);
    loadIncidents(shift.id);
    loadActivities(shift.id);
  };

  useEffect(() => {
    if (initialShiftId && shifts.length > 0) {
      const shift = shifts.find(s => s.id === initialShiftId);
      if (shift) {
        handleOpenDetail(shift);
      }
    }
  }, [initialShiftId, shifts]);

  const loadAssignments = async (shiftId: string) => {
    setIsLoadingAssignments(true);
    try {
      console.log('--- [DEBUG] fetchAssignments START ---');
      const assignments = await ProductionService.getWorkerAssignments(shiftId);
      console.log('--- [DEBUG] fetchAssignments SUCCESS ---', assignments);
      setCurrentAssignments(assignments);
    } catch (err) {
      console.error('--- [DEBUG] fetchAssignments ERROR ---', err);
    } finally {
      setIsLoadingAssignments(false);
    }
  };

  const loadLogs = async (shiftId: string) => {
    setIsLoadingLogs(true);
    try {
      console.log('--- [DEBUG] fetchShiftLog START ---');
      const logs = await ProductionService.getShiftLogs(shiftId);
      console.log('--- [DEBUG] fetchShiftLog SUCCESS ---', logs);
      setCurrentLogs(logs);
    } catch (err) {
      console.error('--- [DEBUG] fetchShiftLog ERROR ---', err);
    } finally {
      setIsLoadingLogs(false);
    }
  };

  const loadIncidents = async (shiftId: string) => {
    setIsLoadingIncidents(true);
    try {
      console.log('--- [DEBUG] fetchTurnIncidents START ---');
      const incidents = await ProductionService.getTurnIncidents(shiftId);
      console.log('--- [DEBUG] fetchTurnIncidents SUCCESS ---', incidents);
      setCurrentIncidents(incidents);
    } catch (err) {
      console.error('--- [DEBUG] fetchTurnIncidents ERROR ---', err);
    } finally {
      setIsLoadingIncidents(false);
    }
  };

  const loadActivities = async (shiftId: string) => {
    setIsLoadingActivities(true);
    try {
      console.log('--- [DEBUG] fetchShiftActivities START ---');
      const activities = await ProductionService.getShiftActivities(shiftId);
      console.log('--- [DEBUG] fetchShiftActivities SUCCESS ---', activities);
      setCurrentActivities(activities);
    } catch (err) {
      console.error('--- [DEBUG] fetchShiftActivities ERROR ---', err);
    } finally {
      setIsLoadingActivities(false);
    }
  };

  const handleOpenCauseModal = async (type: string) => {
    const incidentType = type === 'Inicio de espera' ? 'espera' : 'averia';
    setIsLoadingCauses(true);
    setIsCauseModalOpen(true);
    setIncidentNotes('');
    try {
      console.log('--- [DEBUG] fetchIncidentCauses START ---', { incidentType });
      const causes = await MasterDataService.getIncidentCauses(incidentType);
      console.log('--- [DEBUG] fetchIncidentCauses SUCCESS ---', causes);
      setIncidentCauses(causes);
    } catch (err) {
      console.error('--- [DEBUG] fetchIncidentCauses ERROR ---', err);
    } finally {
      setIsLoadingCauses(false);
    }
  };

  const handleOpenCloseIncidentModal = async (type: string) => {
    if (!selectedShift) return;
    
    const incidentType = type === 'Fin de espera' ? 'espera' : 'averia';
    console.log('--- [DEBUG] handleOpenCloseIncidentModal START ---', { incidentType });
    const openIncidents = currentIncidents.filter(i => i.incident_type === incidentType && i.status === 'open');
    console.log(`--- [DEBUG] Open ${incidentType} found:`, openIncidents.length);
    
    if (openIncidents.length === 0) {
      alert(`No hay ${incidentType === 'averia' ? 'averías' : 'esperas'} abiertas en este turno.`);
      setSelectedEventType(null);
      return;
    }
    
    setOpenIncidentsToClose(openIncidents);
    setIsCloseIncidentModalOpen(true);
  };

  const handleConfirmCloseIncident = async (incident: Incident) => {
    if (!selectedShift || !selectedEventType) return;

    setIsRegisteringEvent(true);
    
    const logData: Omit<ShiftLog, 'id' | 'created_at'> = {
      shift_id: selectedShift.id,
      process_stage: selectedShift.process_stage,
      line_id: selectedShift.line_id,
      event_type: selectedEventType,
      event_time: new Date().toISOString(),
      notes: `Cierre de ${incident.incident_type === 'averia' ? 'avería' : 'espera'}: ${incident.cause_category} - ${incident.cause}${incident.notes ? ` (${incident.notes})` : ''}`,
    };

    try {
      console.log('--- [DEBUG] handleConfirmCloseIncident START ---', { incidentId: incident.id });
      
      // 1. Close the incident
      await ProductionService.closeIncidentById(incident.id);
      console.log('--- [DEBUG] Incident closed successfully (incidents table update) ---');
      
      // 2. Create shift log
      await ProductionService.createShiftLog(logData);
      console.log('--- [DEBUG] Shift log created successfully (shift_log table insert) ---');

      // Refresh data
      await Promise.all([
        loadLogs(selectedShift.id),
        loadIncidents(selectedShift.id),
        loadAssignments(selectedShift.id),
        fetchInitialData()
      ]);

      setIsCloseIncidentModalOpen(false);
      setSelectedEventType(null);
      setOpenIncidentsToClose([]);
    } catch (err) {
      console.error('--- [DEBUG] handleConfirmCloseIncident ERROR ---', err);
      alert('Error al cerrar la incidencia.');
    } finally {
      setIsRegisteringEvent(false);
    }
  };

  const handleOpenFinActividadModal = () => {
    if (!currentLogs) return;
    
    const starts = currentLogs.filter(l => l.event_type === 'Inicio de actividad');
    const ends = currentLogs.filter(l => l.event_type === 'Fin de actividad');
    
    const open = starts.filter(start => {
      const isClosed = ends.some(end => end.notes?.includes(`[REF:${start.id}]`));
      return !isClosed;
    });

    console.log('--- [DEBUG] Open activities detected ---', open);
    
    if (open.length === 0) {
      alert('No hay actividades abiertas para cerrar.');
      return;
    }
    
    setOpenActivities(open);
    setIsFinActividadModalOpen(true);
  };

  const handleConfirmFinActividad = async (startLog: ShiftLog) => {
    if (!selectedShift) return;

    // Find matching open activity in shift_activities
    const matchingActivity = currentActivities.find(a => 
      a.status === 'open' && 
      a.format_id === startLog.format_id && 
      a.lot_id === startLog.lot_id
    );

    setActivityToClose({ log: startLog, activity: matchingActivity });
    setIsFinActividadModalOpen(false);
    setIsProductionDataModalOpen(true);
  };

  const handleFinalizeActivity = async (units: number, kg: number | null, notes: string) => {
    if (!selectedShift || !activityToClose) {
      console.warn('--- [DEBUG] handleFinalizeActivity: Missing selectedShift or activityToClose ---', {
        selectedShift: !!selectedShift,
        activityToClose: !!activityToClose
      });
      return;
    }

    setIsRegisteringEvent(true);
    try {
      const { log: startLog, activity } = activityToClose;
      
      console.log('--- [DEBUG] handleFinalizeActivity START ---', {
        startLogId: startLog.id,
        activityId: activity?.id,
        units,
        kg,
        notes
      });

      // 1. Create the "Fin de actividad" log
      const logData: Omit<ShiftLog, 'id' | 'created_at'> = {
        shift_id: selectedShift.id,
        process_stage: selectedShift.process_stage,
        line_id: selectedShift.line_id,
        event_type: 'Fin de actividad',
        event_time: new Date().toISOString(),
        notes: notes || `Cierre de actividad iniciada a las ${new Date(startLog.event_time).toLocaleTimeString()} [REF:${startLog.id}]`,
        format_id: startLog.format_id,
        lot_id: startLog.lot_id,
      };

      console.log('--- [DEBUG] handleFinalizeActivity: Creating log ---', logData);
      const newLog = await ProductionService.createShiftLog(logData);
      console.log('--- [DEBUG] handleFinalizeActivity: Log created SUCCESS ---', newLog.id);

      // 2. Update the shift_activity if found
      if (activity) {
        const updatePayload = {
          ended_at: logData.event_time,
          produced_units: units,
          produced_kg: kg,
          notes: notes
        };
        
        console.log('--- [DEBUG] handleFinalizeActivity: Updating shift_activity ---', {
          id: activity.id,
          payload: updatePayload
        });
        
        const updatedActivity = await ProductionService.endShiftActivity(activity.id, updatePayload);
        console.log('--- [DEBUG] handleFinalizeActivity: shift_activity updated SUCCESS ---', {
          id: updatedActivity.id,
          produced_units: updatedActivity.produced_units,
          produced_kg: updatedActivity.produced_kg
        });
      } else {
        console.warn('--- [DEBUG] handleFinalizeActivity: No matching ShiftActivity found to close. Only log created. ---');
      }

      // Refresh data
      console.log('--- [DEBUG] Refreshing data after finalize ---');
      await Promise.all([
        loadLogs(selectedShift.id),
        loadIncidents(selectedShift.id),
        loadActivities(selectedShift.id),
        loadAssignments(selectedShift.id),
        fetchInitialData()
      ]);

      setIsProductionDataModalOpen(false);
      setActivityToClose(null);
    } catch (err) {
      console.error('--- [DEBUG] handleFinalizeActivity ERROR ---', err);
      alert('Error al finalizar la actividad.');
    } finally {
      setIsRegisteringEvent(false);
    }
  };

  const handleConfirmIncidentWithCause = async (cause: IncidentCause) => {
    if (!selectedShift || !selectedEventType) return;

    // 1. Identify current open activity
    const openActivity = activitiesBreakdown.find(a => a.is_open);
    
    if (!openActivity) {
      alert('No hay una actividad activa a la que asociar esta incidencia. Por favor, inicie una actividad primero.');
      return;
    }

    console.log('--- [DEBUG] Active Activity Detected for Incident ---', {
      activityId: openActivity.id,
      formatId: openActivity.format?.id,
      lotId: openActivity.lot?.id
    });

    setIsRegisteringEvent(true);
    const logData: Omit<ShiftLog, 'id' | 'created_at'> = {
      shift_id: selectedShift.id,
      process_stage: selectedShift.process_stage,
      line_id: selectedShift.line_id,
      format_id: openActivity.format?.id,
      lot_id: openActivity.lot?.id,
      event_type: selectedEventType,
      event_time: new Date().toISOString(),
      notes: incidentNotes 
        ? `${incidentNotes} (Causa: ${cause.category} - ${cause.cause})`
        : `Causa: ${cause.category} - ${cause.cause}`,
    };

    const incidentData: Omit<Incident, 'id' | 'created_at'> = {
      shift_id: selectedShift.id,
      line_id: selectedShift.line_id,
      format_id: openActivity.format?.id,
      lot_id: openActivity.lot?.id,
      incident_type: selectedEventType === 'Inicio de espera' ? 'espera' : 'averia',
      cause_category: cause.category,
      cause: cause.cause,
      started_at: new Date().toISOString(),
      status: 'open',
      notes: incidentNotes
    };

    try {
      console.log('--- [DEBUG] handleConfirmIncidentWithCause START ---');
      console.log('Log Payload:', logData);
      console.log('Incident Payload:', incidentData);

      const [newLog, newIncident] = await Promise.all([
        ProductionService.createShiftLog(logData),
        ProductionService.openIncident(incidentData)
      ]);

      console.log('--- [DEBUG] handleConfirmIncidentWithCause SUCCESS ---', { newLog, newIncident });

      // Refresh logs and incidents
      await Promise.all([
        loadLogs(selectedShift.id),
        loadIncidents(selectedShift.id),
        loadAssignments(selectedShift.id),
        fetchInitialData()
      ]);

      setIsCauseModalOpen(false);
      setSelectedEventType(null);
    } catch (err) {
      console.error('--- [DEBUG] handleConfirmIncidentWithCause ERROR ---', err);
      alert('Error al registrar la incidencia con causa.');
    } finally {
      setIsRegisteringEvent(false);
    }
  };

  const formatDuration = (ms: number) => {
    const totalMinutes = Math.floor(ms / (1000 * 60));
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return `${hours.toString().padStart(2, '0')}h ${minutes.toString().padStart(2, '0')}m`;
  };

  const currentContext = useMemo(() => {
    if (!selectedShift || !currentLogs) return null;

    // Helper to find open activities
    const getOpenActivities = (logs: ShiftLog[]) => {
      const starts = logs.filter(l => l.event_type === 'Inicio de actividad');
      const ends = logs.filter(l => l.event_type === 'Fin de actividad');
      return starts.filter(start => {
        const isClosed = ends.some(end => end.notes?.includes(`[REF:${start.id}]`));
        return !isClosed;
      });
    };

    const activeActivities = getOpenActivities(currentLogs);
    
    // Last activity (open or not) to determine format/lot context
    const lastActivity = [...currentLogs]
      .reverse()
      .find(log => log.event_type === 'Inicio de actividad');

    // Determine current status
    let status: 'actividad' | 'espera' | 'averia' | 'sin_inicio' | 'cerrado' = 'sin_inicio';
    
    if (selectedShift.status === 'closed' || selectedShift.status === 'completed') {
      status = 'cerrado';
    } else {
      const openBreakdown = currentIncidents.find(i => i.incident_type === 'averia' && i.status === 'open');
      const openWait = currentIncidents.find(i => i.incident_type === 'espera' && i.status === 'open');
      
      if (openBreakdown) {
        status = 'averia';
      } else if (openWait) {
        status = 'espera';
      } else if (activeActivities.length > 0) {
        status = 'actividad';
      }
    }

    console.log('--- [DEBUG] currentContext recalculated ---', {
      activeFormat: lastActivity?.format?.name,
      activeLot: lastActivity?.lot?.lot_number,
      status,
      shiftStatus: selectedShift.status,
      openActivitiesCount: activeActivities.length,
      finalStatusLabel: status === 'cerrado' ? 'TURNO CERRADO' : status
    });

    return {
      activeFormat: lastActivity?.format,
      activeLot: lastActivity?.lot,
      status
    };
  }, [selectedShift, currentLogs, currentIncidents, currentActivities, currentAssignments, formatMaterials, auxiliaries]);

  const shiftMetrics = useMemo(() => {
    if (!selectedShift) return null;

    const isClosed = selectedShift.status === 'closed' || selectedShift.status === 'completed';
    const now = new Date();
    const rawStartedAt = selectedShift.started_at;
    const rawEndedAt = selectedShift.ended_at;
    const effectiveNow = (isClosed && rawEndedAt) ? new Date(rawEndedAt) : now;
    
    // Priority 1: shifts.started_at
    let startTime = rawStartedAt ? new Date(rawStartedAt) : null;
    let isValidStart = startTime && !isNaN(startTime.getTime()) && startTime.getFullYear() > 1970;
    let debugMode = 'shifts.started_at';

    // Priority 2: Fallback to shift_log
    let firstActivityLogTime: string | null = null;
    if (!isValidStart) {
      const activityLogs = currentLogs
        .filter(log => log.event_type === 'Inicio de actividad')
        .sort((a, b) => new Date(a.event_time).getTime() - new Date(b.event_time).getTime());
      
      if (activityLogs.length > 0) {
        firstActivityLogTime = activityLogs[0].event_time;
        startTime = new Date(firstActivityLogTime);
        isValidStart = startTime && !isNaN(startTime.getTime()) && startTime.getFullYear() > 1970;
        debugMode = 'shift_log.inicio_actividad';
      }
    }
    
    const endTime = rawEndedAt ? new Date(rawEndedAt) : null;
    const isValidEnd = endTime && !isNaN(endTime.getTime()) && endTime.getFullYear() > 1970;

    let totalElapsed: number | null = null;
    let calculationStatus = 'invalid';

    if (isValidStart && startTime) {
      if (selectedShift.status === 'active') {
        totalElapsed = Math.max(0, now.getTime() - startTime.getTime());
        calculationStatus = `active (${debugMode})`;
      } else if (isClosed) {
        if (isValidEnd && endTime) {
          totalElapsed = Math.max(0, endTime.getTime() - startTime.getTime());
          calculationStatus = `completed/closed (${debugMode} to ended_at)`;
        } else {
          calculationStatus = 'completed/closed but invalid ended_at';
        }
      } else {
        calculationStatus = `other status: ${selectedShift.status}`;
      }
    } else {
      calculationStatus = 'no valid start found in shifts or logs';
    }

    let totalWait = 0;
    let totalBreakdown = 0;
    let openCount = 0;
    let closedCount = 0;

    currentIncidents.forEach(incident => {
      const iStart = new Date(incident.started_at);
      const iEnd = incident.ended_at ? new Date(incident.ended_at) : effectiveNow;
      const duration = Math.max(0, iEnd.getTime() - iStart.getTime());

      if (incident.incident_type === 'espera') {
        totalWait += duration;
      } else if (incident.incident_type === 'averia') {
        totalBreakdown += duration;
      }

      if (incident.status === 'open') {
        openCount++;
      } else if (incident.status === 'closed') {
        closedCount++;
      }
    });

    const totalProductive = totalElapsed !== null ? Math.max(0, totalElapsed - totalWait - totalBreakdown) : 0;

    console.log('--- [DEBUG] Shift Metrics Calculation ---', {
      shiftStatus: selectedShift.status,
      isClosed,
      effectiveNow: effectiveNow.toISOString(),
      calculationStatus,
      totalElapsed: totalElapsed !== null ? formatDuration(totalElapsed) : 'N/A',
      totalWait: formatDuration(totalWait),
      totalBreakdown: formatDuration(totalBreakdown),
      totalProductive: formatDuration(totalProductive)
    });

    return {
      totalElapsed,
      totalWait,
      totalBreakdown,
      totalProductive,
      openCount,
      closedCount
    };
  }, [selectedShift, currentIncidents, currentLogs]);

  const activitiesBreakdown = useMemo(() => {
    if (!selectedShift || !currentLogs || !currentIncidents) return [];

    const isClosed = selectedShift.status === 'closed' || selectedShift.status === 'completed';
    const now = new Date();
    const effectiveNow = (isClosed && selectedShift.ended_at) ? new Date(selectedShift.ended_at) : now;

    // 1. Identify "Inicio de actividad" logs
    const startLogs = currentLogs
      .filter(l => l.event_type === 'Inicio de actividad')
      .sort((a, b) => new Date(a.event_time).getTime() - new Date(b.event_time).getTime());

    // 2. Identify "Fin de actividad" logs
    const endLogs = currentLogs.filter(l => l.event_type === 'Fin de actividad');

    const activities = startLogs.map(start => {
      // Find corresponding end log using the [REF:id] pattern in notes
      const end = endLogs.find(e => e.notes?.includes(`[REF:${start.id}]`));
      
      const startTime = new Date(start.event_time);
      const endTime = end ? new Date(end.event_time) : effectiveNow;
      const isOpen = !end;

      const totalDuration = Math.max(0, endTime.getTime() - startTime.getTime());

      // Calculate incidents within this activity's interval
      let waitTime = 0;
      let breakdownTime = 0;

      currentIncidents.forEach(incident => {
        // Check if incident belongs to this activity's context
        // If incident has format/lot, it must match the activity's format/lot
        // If it doesn't have them, we fallback to time overlap only
        const matchesContext = 
          (!incident.format_id || incident.format_id === start.format_id) &&
          (!incident.lot_id || incident.lot_id === start.lot_id);

        if (!matchesContext) return;

        const iStart = new Date(incident.started_at);
        const iEnd = incident.ended_at ? new Date(incident.ended_at) : effectiveNow;

        // Calculate overlap between activity [startTime, endTime] and incident [iStart, iEnd]
        const overlapStart = Math.max(startTime.getTime(), iStart.getTime());
        const overlapEnd = Math.min(endTime.getTime(), iEnd.getTime());
        const overlap = Math.max(0, overlapEnd - overlapStart);

        if (incident.incident_type === 'espera') {
          waitTime += overlap;
        } else if (incident.incident_type === 'averia') {
          breakdownTime += overlap;
        }
      });

      const productiveTime = Math.max(0, totalDuration - waitTime - breakdownTime);
      
      // Find matching ShiftActivity for production data
      const matchingActivity = currentActivities.find(a => 
        a.format_id === start.format_id && 
        a.lot_id === start.lot_id &&
        Math.abs(new Date(a.started_at).getTime() - new Date(start.event_time).getTime()) < 5000 // 5s tolerance
      );

      // Calculate costs
      const costs = CostService.calculateActivityCosts(
        { ...matchingActivity, id: start.id, started_at: start.event_time, ended_at: end ? end.event_time : undefined, format_id: start.format_id || '', lot_id: start.lot_id || '', shift_id: selectedShift.id, status: isOpen ? 'open' : 'closed', produced_units: matchingActivity?.produced_units || 0, produced_kg: matchingActivity?.produced_kg || 0 },
        currentAssignments,
        formatMaterials,
        auxiliaries,
        start.format || undefined
      );

      return {
        id: start.id,
        start_time: start.event_time,
        end_time: end ? end.event_time : null,
        format: start.format || null,
        lot: start.lot || null,
        total_duration: totalDuration,
        wait_time: waitTime,
        breakdown_time: breakdownTime,
        productive_time: productiveTime,
        is_open: isOpen,
        produced_units: matchingActivity?.produced_units || 0,
        produced_kg: matchingActivity?.produced_kg || 0,
        notes: matchingActivity?.notes || start.notes,
        costs
      };
    });

    console.log('--- [DEBUG] Activities Breakdown Calculated ---', {
      shiftId: selectedShift.id,
      count: activities.length,
      activities: activities.map(a => ({
        id: a.id,
        format: a.format?.name,
        lot: a.lot?.lot_number,
        duration: formatDuration(a.total_duration),
        productive: formatDuration(a.productive_time),
        isOpen: a.is_open
      }))
    });

    return activities;
  }, [selectedShift, currentLogs, currentIncidents, currentActivities, currentAssignments, formatMaterials, auxiliaries]);

  const formatProductivity = useMemo(() => {
    if (!activitiesBreakdown || activitiesBreakdown.length === 0) return [];

    const productivityMap: Record<string, {
      format_name: string;
      format_code: string;
      total_duration: number;
      wait_time: number;
      breakdown_time: number;
      productive_time: number;
      produced_units: number;
      produced_kg: number;
      labor_cost: number;
      auxiliary_cost: number;
      total_cost: number;
    }> = {};

    activitiesBreakdown.forEach(activity => {
      const formatId = activity.format?.id || 'unknown';
      const formatName = activity.format?.name || 'Sin Formato';
      const formatCode = activity.format?.code || 'S/C';

      if (!productivityMap[formatId]) {
        productivityMap[formatId] = {
          format_name: formatName,
          format_code: formatCode,
          total_duration: 0,
          wait_time: 0,
          breakdown_time: 0,
          productive_time: 0,
          produced_units: 0,
          produced_kg: 0,
          labor_cost: 0,
          auxiliary_cost: 0,
          total_cost: 0
        };
      }

      productivityMap[formatId].total_duration += activity.total_duration;
      productivityMap[formatId].wait_time += activity.wait_time;
      productivityMap[formatId].breakdown_time += activity.breakdown_time;
      productivityMap[formatId].productive_time += activity.productive_time;
      productivityMap[formatId].produced_units += activity.produced_units || 0;
      productivityMap[formatId].produced_kg += activity.produced_kg || 0;
      
      // Add costs to format productivity
      productivityMap[formatId].labor_cost += activity.costs.laborCost;
      productivityMap[formatId].auxiliary_cost += activity.costs.auxiliaryCost;
      productivityMap[formatId].total_cost += activity.costs.totalCost;
    });

    const result = Object.values(productivityMap).sort((a, b) => b.total_duration - a.total_duration);

    console.log('--- [DEBUG] Format Productivity Calculated ---', {
      shiftId: selectedShift?.id,
      formats: result.map(r => ({
        name: r.format_name,
        total: formatDuration(r.total_duration),
        productive: formatDuration(r.productive_time)
      }))
    });

    return result;
  }, [activitiesBreakdown, selectedShift]);

  const handleAssignWorker = async (workerId: string) => {
    if (!selectedShift) return;
    
    if (currentAssignments.some(a => a.worker_id === workerId)) {
      alert('Este trabajador ya está asignado a este turno.');
      return;
    }

    try {
      console.log('--- [DEBUG] assignWorker START ---');
      console.log('Shift ID:', selectedShift.id);
      console.log('Worker ID:', workerId);
      console.log('Process Stage:', selectedShift.process_stage);
      console.log('Line ID:', selectedShift.line_id);

      const newAssignment = await ProductionService.assignWorkerToShift(
        selectedShift.id, 
        workerId,
        selectedShift.process_stage,
        selectedShift.line_id
      );
      
      console.log('--- [DEBUG] assignWorker SUCCESS ---', newAssignment);
      
      // Refresh assignments from Supabase
      console.log('--- [DEBUG] fetchAssignments (after assign) START ---');
      const updatedAssignments = await ProductionService.getWorkerAssignments(selectedShift.id);
      console.log('--- [DEBUG] fetchAssignments (after assign) SUCCESS ---', updatedAssignments);
      setCurrentAssignments(updatedAssignments);
    } catch (err) {
      console.error('--- [DEBUG] assignWorker ERROR ---', err);
      alert('Error al asignar trabajador.');
    }
  };

  const handleRemoveAssignment = async (assignmentId: string) => {
    if (!selectedShift) return;
    try {
      console.log('--- [DEBUG] removeWorkerAssignment START ---');
      console.log('Assignment ID:', assignmentId);
      
      await ProductionService.removeWorkerAssignment(assignmentId);
      
      console.log('--- [DEBUG] removeWorkerAssignment SUCCESS ---');
      
      // Refresh assignments from Supabase
      console.log('--- [DEBUG] fetchAssignments (after remove) START ---');
      const updatedAssignments = await ProductionService.getWorkerAssignments(selectedShift.id);
      console.log('--- [DEBUG] fetchAssignments (after remove) SUCCESS ---', updatedAssignments);
      setCurrentAssignments(updatedAssignments);
    } catch (err) {
      console.error('--- [DEBUG] removeWorkerAssignment ERROR ---', err);
      alert('Error al eliminar asignación.');
    }
  };

  const handleRegisterEvent = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedShift || !selectedEventType) return;

    setIsRegisteringEvent(true);
    const formData = new FormData(e.currentTarget);
    const notes = formData.get('notes') as string || undefined;
    
    const formFormatId = formData.get('format_id') as string || undefined;
    const formLotId = formData.get('lot_id') as string || undefined;

    if (selectedEventType === 'Inicio de actividad') {
      console.log('--- [DEBUG] Inicio de actividad: User selection ---', {
        selectedFormatId: formFormatId,
        selectedLotId: formLotId
      });
    }

    const logData: Omit<ShiftLog, 'id' | 'created_at'> = {
      shift_id: selectedShift.id,
      process_stage: selectedShift.process_stage,
      line_id: selectedShift.line_id,
      event_type: selectedEventType,
      event_time: new Date().toISOString(),
      notes,
      format_id: formFormatId || (selectedEventType !== 'Inicio de actividad' ? currentContext?.activeFormat?.id : undefined),
      lot_id: formLotId || (selectedEventType !== 'Inicio de actividad' ? currentContext?.activeLot?.id : undefined),
    };

    console.log('--- [DEBUG] handleRegisterEvent: Context inheritance ---', {
      formFormatId,
      formLotId,
      inheritedFormatId: currentContext?.activeFormat?.id,
      inheritedLotId: currentContext?.activeLot?.id,
      finalFormatId: logData.format_id,
      finalLotId: logData.lot_id
    });

    try {
      console.log('--- [DEBUG] addShiftEvent START ---');
      console.log('Payload:', logData);
      const newLog = await ProductionService.createShiftLog(logData);
      console.log('--- [DEBUG] addShiftEvent SUCCESS ---', newLog);
      
      // Start Shift Activity if it's an activity start
      if (selectedEventType === 'Inicio de actividad') {
        console.log('--- [DEBUG] Starting ShiftActivity ---');
        await ProductionService.startShiftActivity({
          shift_id: selectedShift.id,
          line_id: selectedShift.line_id,
          format_id: logData.format_id!,
          lot_id: logData.lot_id!,
          started_at: logData.event_time
        });
      }
      
      // Handle Incidents
      if (selectedEventType === 'Fin de espera' || selectedEventType === 'Fin de avería') {
        // These are now handled by handleOpenCloseIncidentModal and handleConfirmCloseIncident
        console.log('--- [DEBUG] handleRegisterEvent: Incident closing event detected, but should be handled by specific modal ---');
      }

      // Refresh logs and incidents from Supabase
      console.log('--- [DEBUG] Refreshing logs, incidents and activities ---');
      await Promise.all([
        loadLogs(selectedShift.id),
        loadIncidents(selectedShift.id),
        loadActivities(selectedShift.id),
        loadAssignments(selectedShift.id),
        fetchInitialData() // Refresh the list too
      ]);
      
      setIsEventModalOpen(false);
      setSelectedEventType(null);
    } catch (err) {
      console.error('--- [DEBUG] handleRegisterEvent ERROR ---', err);
      alert('Error al registrar el evento.');
    } finally {
      setIsRegisteringEvent(false);
    }
  };

  const handleCloseShift = () => {
    if (!selectedShift) return;
    
    console.log('--- [DEBUG] Cerrar turno button clicked ---', { 
      shiftId: selectedShift.id, 
      currentStatus: selectedShift.status 
    });

    if (selectedShift.status === 'closed' || selectedShift.status === 'completed') {
      console.log('--- [DEBUG] Shift already closed, aborting ---');
      alert('Este turno ya está cerrado.');
      return;
    }

    setIsCloseShiftModalOpen(true);
  };

  const handleConfirmCloseShift = async () => {
    if (!selectedShift) return;
    
    console.log('--- [DEBUG] handleConfirmCloseShift START ---', { 
      shiftId: selectedShift.id,
      timestamp: new Date().toISOString()
    });

    try {
      const updates = {
        ended_at: new Date().toISOString(),
        status: 'closed' as const
      };
      
      console.log('--- [DEBUG] Supabase Update Payload ---', updates);

      const updatedShift = await ProductionService.updateShift(selectedShift.id, updates);
      
      console.log('--- [DEBUG] Supabase Update SUCCESS ---', updatedShift);
      
      setSelectedShift(updatedShift);
      setIsCloseShiftModalOpen(false);

      // Refresh all related data
      console.log('--- [DEBUG] Refreshing all data after shift closure ---');
      await Promise.all([
        loadLogs(selectedShift.id),
        loadIncidents(selectedShift.id),
        loadAssignments(selectedShift.id),
        fetchInitialData() // Refresh the list too
      ]);
      
      console.log('--- [DEBUG] Data refresh complete. Final status: TURNO CERRADO ---');
      alert('Turno cerrado correctamente.');
    } catch (err) {
      console.error('--- [DEBUG] handleConfirmCloseShift ERROR ---', err);
      alert('Error al cerrar el turno. Por favor, inténtalo de nuevo.');
    }
  };

  const eventButtons = [
    { type: 'Inicio de actividad', icon: Play, color: 'bg-emerald-500 hover:bg-emerald-600' },
    { type: 'Fin de actividad', icon: Square, color: 'bg-slate-700 hover:bg-slate-800' },
    { type: 'Inicio de espera', icon: Pause, color: 'bg-amber-500 hover:bg-amber-600' },
    { type: 'Fin de espera', icon: Play, color: 'bg-emerald-400 hover:bg-emerald-500' },
    { type: 'Inicio de avería', icon: AlertTriangle, color: 'bg-red-500 hover:bg-red-600' },
    { type: 'Fin de avería', icon: CheckCircle2, color: 'bg-emerald-500 hover:bg-emerald-600' },
  ];

  if (isLoading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-slate-400">
        <Loader2 className="w-12 h-12 animate-spin mb-4 text-blue-500" />
        <p className="font-bold uppercase tracking-widest">Cargando producción...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-800 uppercase tracking-tight">Gestión de Turnos</h2>
          <p className="text-slate-500 font-medium">Control operativo de líneas y personal</p>
        </div>
        <button 
          onClick={handleOpenShiftModal}
          className="flex items-center justify-center gap-3 px-8 py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-bold uppercase tracking-widest transition-all shadow-lg shadow-blue-500/20 active:scale-95"
        >
          <Plus className="w-6 h-6" />
          Nuevo Turno
        </button>
      </div>

      {/* Shifts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {shifts.length > 0 ? (
          shifts.map(shift => (
            <motion.div
              key={shift.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 hover:shadow-md transition-all group"
            >
              <div className="flex justify-between items-start mb-4">
                <div className="p-3 bg-blue-50 rounded-2xl text-blue-600">
                  <Clock className="w-6 h-6" />
                </div>
                <span className={cn(
                  "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest",
                  shift.status === 'active' ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"
                )}>
                  {shift.status === 'active' ? 'En curso' : 'Finalizado'}
                </span>
              </div>

              <div className="space-y-1 mb-6">
                <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">{shift.shift_name}</h3>
                <div className="flex items-center gap-2 text-slate-500 text-sm font-bold uppercase tracking-widest">
                  <Calendar className="w-4 h-4" />
                  {new Date(shift.shift_date).toLocaleDateString('es-ES', { day: '2-digit', month: 'long' })}
                </div>
              </div>

              <div className="bg-slate-50 rounded-2xl p-4 mb-6 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Línea</span>
                  <span className="text-sm font-bold text-slate-700">{shift.line?.name || 'N/A'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Etapa</span>
                  <span className="text-sm font-bold text-slate-700">{shift.process_stage}</span>
                </div>
              </div>

              <button 
                onClick={() => handleOpenDetail(shift)}
                className="w-full flex items-center justify-between p-4 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl transition-all group/btn"
              >
                <div className="flex items-center gap-3">
                  <FileText className="w-5 h-5 text-blue-400" />
                  <span className="font-bold uppercase tracking-widest text-xs">Detalle del Turno</span>
                </div>
                <ChevronRight className="w-5 h-5 group-hover/btn:translate-x-1 transition-transform" />
              </button>
            </motion.div>
          ))
        ) : (
          <div className="col-span-full py-20 bg-white rounded-3xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-400">
            <Calendar className="w-16 h-16 mb-4 opacity-20" />
            <p className="font-bold uppercase tracking-widest">No hay turnos registrados</p>
          </div>
        )}
      </div>

      {/* Create Shift Modal */}
      <AnimatePresence>
        {isShiftModalOpen && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-6 bg-slate-900 text-white flex justify-between items-center">
                <h2 className="text-xl font-bold uppercase tracking-widest">Nuevo Turno</h2>
                <button onClick={() => setIsShiftModalOpen(false)} className="p-2 hover:bg-white/10 rounded-full">
                  <X className="w-6 h-6" />
                </button>
              </div>
              
              <form onSubmit={handleCreateShift} className="p-8 space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-black uppercase tracking-widest text-slate-500">Fecha</label>
                    <input 
                      name="shift_date" 
                      type="date" 
                      defaultValue={new Date().toISOString().split('T')[0]} 
                      required 
                      className="w-full px-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 text-lg font-bold" 
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-black uppercase tracking-widest text-slate-500">Turno</label>
                    <select 
                      name="shift_name" 
                      required 
                      className="w-full px-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 text-lg font-bold"
                    >
                      <option value="Mañana">Mañana</option>
                      <option value="Tarde">Tarde</option>
                      <option value="Noche">Noche</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-slate-500 flex items-center justify-between">
                    Línea de Producción
                    {isRefreshingLines && <Loader2 className="w-3 h-3 animate-spin text-blue-500" />}
                  </label>
                  <select 
                    name="line_id" 
                    required 
                    className={cn(
                      "w-full px-4 py-4 bg-slate-50 border rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 text-lg font-bold transition-all",
                      lineError ? "border-red-300 bg-red-50" : "border-slate-200"
                    )}
                  >
                    {isRefreshingLines ? (
                      <option value="">Cargando líneas...</option>
                    ) : lineError ? (
                      <option value="">{lineError}</option>
                    ) : lines.length > 0 ? (
                      <>
                        <option value="">Seleccionar línea...</option>
                        {lines.map(line => (
                          <option key={line.id} value={line.id}>
                            {line.code ? `${line.code} - ` : ''}{line.name}
                          </option>
                        ))}
                      </>
                    ) : (
                      <option value="">No hay líneas disponibles</option>
                    )}
                  </select>
                  {lineError && (
                    <p className="text-[10px] text-red-500 font-bold uppercase tracking-widest flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {lineError}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-slate-500">Etapa del Proceso</label>
                  <input 
                    name="process_stage" 
                    placeholder="Ej: Envasado, Selección..." 
                    required 
                    className="w-full px-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 text-lg font-bold" 
                  />
                </div>

                <div className="pt-4 flex gap-4">
                  <button
                    type="button"
                    onClick={() => setIsShiftModalOpen(false)}
                    className="flex-1 py-5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-2xl font-bold uppercase tracking-widest transition-all"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-5 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-bold uppercase tracking-widest transition-all shadow-lg shadow-blue-500/20"
                  >
                    Crear Turno
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Detail Modal (Personal & Diario) */}
      <AnimatePresence>
        {isDetailModalOpen && selectedShift && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-5xl bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              {/* Modal Header */}
              <div className="p-6 bg-slate-900 text-white flex justify-between items-center">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-blue-500/20 rounded-xl">
                    <Clock className="w-6 h-6 text-blue-400" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold uppercase tracking-widest">{selectedShift.shift_name} - {selectedShift.line?.name}</h2>
                    <p className="text-slate-400 text-xs font-bold tracking-widest uppercase">
                      {new Date(selectedShift.shift_date).toLocaleDateString()} | {selectedShift.process_stage}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {selectedShift.status !== 'closed' && selectedShift.status !== 'completed' && (
                    <button
                      onClick={handleCloseShift}
                      className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-black uppercase tracking-widest transition-all shadow-lg shadow-red-500/20"
                    >
                      <Power className="w-4 h-4" />
                      Cerrar Turno
                    </button>
                  )}
                  <button onClick={() => setIsDetailModalOpen(false)} className="p-2 hover:bg-white/10 rounded-full">
                    <X className="w-6 h-6" />
                  </button>
                </div>
              </div>

              {/* Current Context Block */}
              <div className="px-6 py-4 bg-white border-b border-slate-200 flex flex-wrap items-center gap-6">
                <div className="flex items-center gap-3">
                  <div className={cn(
                    "w-3 h-3 rounded-full animate-pulse",
                    currentContext?.status === 'actividad' ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]" :
                    currentContext?.status === 'espera' ? "bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.6)]" :
                    currentContext?.status === 'averia' ? "bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.6)]" :
                    currentContext?.status === 'cerrado' ? "bg-slate-900" :
                    "bg-slate-300"
                  )} />
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 leading-none mb-1">Estado Actual</p>
                    <p className="text-xs font-black uppercase tracking-widest text-slate-900">
                      {currentContext?.status === 'actividad' ? 'En Actividad' :
                       currentContext?.status === 'espera' ? 'En Espera' :
                       currentContext?.status === 'averia' ? 'En Avería' :
                       currentContext?.status === 'cerrado' ? 'TURNO CERRADO' :
                       'Sin Actividad Iniciada'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Metrics Block */}
              <div className="grid grid-cols-2 md:grid-cols-6 gap-4 p-6 bg-slate-50 border-b border-slate-200">
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Tiempo Total</p>
                  <p className="text-lg font-black text-slate-900">
                    {shiftMetrics?.totalElapsed !== null ? formatDuration(shiftMetrics?.totalElapsed || 0) : 'Sin inicio válido'}
                  </p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm border-emerald-100 bg-emerald-50/10">
                  <p className="text-[10px] font-black uppercase tracking-widest text-emerald-600 mb-1">Tiempo Productivo</p>
                  <p className="text-lg font-black text-emerald-700">
                    {formatDuration(shiftMetrics?.totalProductive || 0)}
                  </p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1 text-blue-500">En Espera</p>
                  <p className="text-lg font-black text-blue-600">{formatDuration(shiftMetrics?.totalWait || 0)}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1 text-red-500">En Avería</p>
                  <p className="text-lg font-black text-red-600">{formatDuration(shiftMetrics?.totalBreakdown || 0)}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1 text-amber-500">Abiertas</p>
                  <p className="text-lg font-black text-amber-600">{shiftMetrics?.openCount || 0}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1 text-emerald-500">Cerradas</p>
                  <p className="text-lg font-black text-emerald-600">{shiftMetrics?.closedCount || 0}</p>
                </div>
              </div>

              {/* Tabs Navigation */}
              <div className="flex bg-slate-100 p-1 border-b border-slate-200">
                <button
                  onClick={() => setActiveTab('personal')}
                  className={cn(
                    "flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl font-bold uppercase tracking-widest text-xs transition-all",
                    activeTab === 'personal' ? "bg-white text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-700"
                  )}
                >
                  <Users className="w-4 h-4" />
                  Personal
                </button>
                <button
                  onClick={() => setActiveTab('diario')}
                  className={cn(
                    "flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl font-bold uppercase tracking-widest text-xs transition-all",
                    activeTab === 'diario' ? "bg-white text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-700"
                  )}
                >
                  <History className="w-4 h-4" />
                  Diario de Turno
                </button>
                <button
                  onClick={() => setActiveTab('incidencias')}
                  className={cn(
                    "flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl font-bold uppercase tracking-widest text-xs transition-all",
                    activeTab === 'incidencias' ? "bg-white text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-700"
                  )}
                >
                  <AlertTriangle className="w-4 h-4" />
                  Incidencias
                </button>
                <button
                  onClick={() => setActiveTab('produccion')}
                  className={cn(
                    "flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl font-bold uppercase tracking-widest text-xs transition-all",
                    activeTab === 'produccion' ? "bg-white text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-700"
                  )}
                >
                  <Layers className="w-4 h-4" />
                  Producción
                </button>
              </div>

              <div className="flex-grow overflow-y-auto">
                {activeTab === 'personal' ? (
                  <div key="personal" className="min-h-full flex flex-col md:flex-row">
                    {/* Left: Current Assignments */}
                    <div className="flex-1 p-8 border-r border-slate-100">
                      <h3 className="text-sm font-black uppercase tracking-widest text-slate-900 mb-6 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        Trabajadores Asignados
                      </h3>

                      {isLoadingAssignments ? (
                        <div className="flex justify-center py-12">
                          <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
                        </div>
                      ) : currentAssignments.length > 0 ? (
                        <div className="space-y-3">
                          {currentAssignments.map(assignment => (
                            <div key={assignment.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100 group">
                              <div className="flex items-center gap-4">
                                <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center font-black text-blue-600 border border-slate-200">
                                  {assignment.worker?.employee_code}
                                </div>
                                <div>
                                  <p className="font-bold text-slate-800">{assignment.worker?.full_name}</p>
                                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{assignment.worker?.job_title}</p>
                                </div>
                              </div>
                              <button 
                                onClick={() => handleRemoveAssignment(assignment.id)}
                                disabled={selectedShift.status === 'closed' || selectedShift.status === 'completed'}
                                className={cn(
                                  "p-2 rounded-lg transition-all",
                                  (selectedShift.status === 'closed' || selectedShift.status === 'completed')
                                    ? "text-slate-200 cursor-not-allowed"
                                    : "text-slate-300 hover:text-red-600 hover:bg-red-50"
                                )}
                              >
                                <Trash2 className="w-5 h-5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="py-12 text-center text-slate-400">
                          <p className="font-bold uppercase tracking-widest text-xs">No hay trabajadores asignados</p>
                        </div>
                      )}
                    </div>

                    {/* Right: Available Workers */}
                    <div className="w-full md:w-80 bg-slate-50 p-8">
                      <h3 className="text-sm font-black uppercase tracking-widest text-slate-900 mb-6 flex items-center gap-2">
                        <UserPlus className="w-4 h-4 text-blue-500" />
                        Asignar Personal
                      </h3>
                      <div className="space-y-2">
                        {workers.map(worker => {
                          const isAssigned = currentAssignments.some(a => a.worker_id === worker.id);
                          return (
                            <button
                              key={worker.id}
                              disabled={isAssigned || selectedShift.status === 'closed' || selectedShift.status === 'completed'}
                              onClick={() => handleAssignWorker(worker.id)}
                              className={cn(
                                "w-full flex items-center gap-3 p-3 rounded-xl border transition-all text-left",
                                (isAssigned || selectedShift.status === 'closed' || selectedShift.status === 'completed')
                                  ? "bg-white opacity-50 border-slate-200 cursor-not-allowed" 
                                  : "bg-white border-slate-200 hover:border-blue-500 hover:shadow-sm active:scale-95"
                              )}
                            >
                              <div className="w-8 h-8 bg-slate-100 rounded-lg flex items-center justify-center text-[10px] font-black text-slate-500">
                                {worker.employee_code}
                              </div>
                              <div className="flex-grow">
                                <p className="text-xs font-bold text-slate-800 truncate">{worker.full_name}</p>
                                <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 truncate">{worker.job_title}</p>
                              </div>
                              {!isAssigned && <Plus className="w-4 h-4 text-blue-500" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                ) : activeTab === 'diario' ? (
                  <div key="diario" className="min-h-full flex flex-col p-8">
                    {/* Event Registration Buttons */}
                    <div className="mb-10">
                      <h3 className="text-sm font-black uppercase tracking-widest text-slate-900 mb-6 flex items-center gap-2">
                        <Play className="w-4 h-4 text-blue-500" />
                        Registrar Evento
                      </h3>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                        {eventButtons.map((btn) => (
                          <button
                            key={btn.type}
                            disabled={selectedShift.status === 'closed' || selectedShift.status === 'completed'}
                            onClick={() => {
                              if (selectedShift.status === 'closed' || selectedShift.status === 'completed') return;
                              setSelectedEventType(btn.type);
                              if (btn.type === 'Inicio de espera' || btn.type === 'Inicio de avería') {
                                handleOpenCauseModal(btn.type);
                              } else if (btn.type === 'Fin de avería' || btn.type === 'Fin de espera') {
                                handleOpenCloseIncidentModal(btn.type);
                              } else if (btn.type === 'Fin de actividad') {
                                handleOpenFinActividadModal();
                              } else {
                                setIsEventModalOpen(true);
                              }
                            }}
                            className={cn(
                              "flex flex-col items-center justify-center gap-3 p-6 rounded-3xl text-white transition-all shadow-lg shadow-slate-200",
                              (selectedShift.status === 'closed' || selectedShift.status === 'completed')
                                ? "bg-slate-300 opacity-50 cursor-not-allowed"
                                : btn.color + " active:scale-95"
                            )}
                          >
                            <btn.icon className="w-8 h-8" />
                            <span className="text-[10px] font-black uppercase tracking-widest text-center leading-tight">
                              {btn.type}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Shift Log Table */}
                    <div className="flex-grow">
                      <div className="flex items-center justify-between mb-6">
                        <h3 className="text-sm font-black uppercase tracking-widest text-slate-900 flex items-center gap-2">
                          <History className="w-4 h-4 text-slate-500" />
                          Diario de Turno
                        </h3>
                        <button 
                          onClick={() => selectedShift && loadLogs(selectedShift.id)}
                          className="p-2 text-slate-400 hover:text-blue-600 transition-colors"
                          title="Actualizar diario"
                        >
                          <History className={cn("w-4 h-4", isLoadingLogs && "animate-spin")} />
                        </button>
                      </div>

                      {isLoadingLogs ? (
                        <div className="flex justify-center py-12">
                          <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
                        </div>
                      ) : currentLogs.length > 0 ? (
                        <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="bg-slate-50 border-b border-slate-200">
                                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Hora</th>
                                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Evento</th>
                                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Formato / Lote</th>
                                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Notas</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {currentLogs.map((log) => (
                                <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                                  <td className="px-6 py-4">
                                    <span className="text-sm font-bold text-slate-600">
                                      {new Date(log.event_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                  </td>
                                  <td className="px-6 py-4">
                                    <span className={cn(
                                      "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest",
                                      log.event_type.includes('Inicio') ? "bg-emerald-100 text-emerald-700" :
                                      log.event_type.includes('Fin') ? "bg-slate-100 text-slate-700" :
                                      log.event_type.includes('avería') ? "bg-red-100 text-red-700" :
                                      "bg-blue-100 text-blue-700"
                                    )}>
                                      {log.event_type}
                                    </span>
                                  </td>
                                  <td className="px-6 py-4">
                                    <div className="space-y-1">
                                      {log.format && (
                                        <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                                          <Package className="w-3 h-3 text-blue-500" />
                                          {log.format.name}
                                        </div>
                                      )}
                                      {log.lot && (
                                        <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                                          <Hash className="w-3 h-3 text-indigo-500" />
                                          {log.lot.lot_number}
                                        </div>
                                      )}
                                      {!log.format && !log.lot && <span className="text-slate-300">-</span>}
                                    </div>
                                  </td>
                                  <td className="px-6 py-4">
                                    {log.notes?.includes('(Causa:') ? (
                                      <div className="space-y-1">
                                        <p className="text-sm text-slate-700 font-bold">
                                          {log.notes.split(' (Causa:')[0]}
                                        </p>
                                        <p className="text-[10px] font-black uppercase tracking-widest text-blue-600 bg-blue-50 px-2 py-1 rounded-lg inline-block">
                                          Causa: {log.notes.split('(Causa: ')[1]?.replace(')', '')}
                                        </p>
                                      </div>
                                    ) : log.notes?.startsWith('Causa:') ? (
                                      <p className="text-[10px] font-black uppercase tracking-widest text-blue-600 bg-blue-50 px-2 py-1 rounded-lg inline-block">
                                        {log.notes}
                                      </p>
                                    ) : (
                                      <p className="text-sm text-slate-500 italic">{log.notes || '-'}</p>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <div className="py-20 bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-400">
                          <History className="w-12 h-12 mb-4 opacity-20" />
                          <p className="font-bold uppercase tracking-widest text-xs">No hay eventos registrados</p>
                        </div>
                      )}
                    </div>
                  </div>
                ) : activeTab === 'incidencias' ? (
                  <div key="incidencias" className="min-h-full p-8">
                    <div className="flex items-center justify-between mb-8">
                      <h3 className="text-sm font-black uppercase tracking-widest text-slate-900 flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-amber-500" />
                        Incidencias del Turno
                      </h3>
                      <button 
                        onClick={() => selectedShift && loadIncidents(selectedShift.id)}
                        className="p-2 text-slate-400 hover:text-blue-600 transition-colors"
                        title="Actualizar incidencias"
                      >
                        <History className={cn("w-4 h-4", isLoadingIncidents && "animate-spin")} />
                      </button>
                    </div>

                    {isLoadingIncidents ? (
                      <div className="flex justify-center py-12">
                        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
                      </div>
                    ) : currentIncidents.length > 0 ? (
                      <div className="grid grid-cols-1 gap-4">
                        {currentIncidents.map((incident) => (
                          <div key={incident.id} className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                            <div className="flex justify-between items-start mb-4">
                              <div className="flex items-center gap-3">
                                <div className={cn(
                                  "p-2 rounded-lg",
                                  incident.incident_type === 'averia' ? "bg-red-100 text-red-600" : "bg-amber-100 text-amber-600"
                                )}>
                                  <AlertTriangle className="w-5 h-5" />
                                </div>
                                <div>
                                  <h4 className="font-black text-slate-800 uppercase tracking-tight">
                                    {incident.incident_type === 'averia' ? 'Avería' : 'Espera'}
                                  </h4>
                                  {incident.cause && (
                                    <p className="text-[10px] font-bold text-blue-600 uppercase tracking-widest">
                                      {incident.cause_category}: {incident.cause}
                                    </p>
                                  )}
                                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                                    ID: {incident.id.split('-')[0]}
                                  </p>
                                </div>
                              </div>
                              <span className={cn(
                                "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest",
                                incident.status === 'open' ? "bg-red-100 text-red-700 animate-pulse" : "bg-slate-100 text-slate-500"
                              )}>
                                {incident.status === 'open' ? 'Abierta' : 'Cerrada'}
                              </span>
                            </div>

                            <div className="grid grid-cols-2 gap-4 mb-4">
                              <div className="bg-slate-50 rounded-xl p-3">
                                <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-1">Inicio</p>
                                <p className="text-sm font-bold text-slate-700">
                                  {new Date(incident.started_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </p>
                              </div>
                              <div className="bg-slate-50 rounded-xl p-3">
                                <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-1">Fin</p>
                                <p className="text-sm font-bold text-slate-700">
                                  {incident.ended_at 
                                    ? new Date(incident.ended_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                                    : '--:--'}
                                </p>
                              </div>
                            </div>

                            {(incident.format || incident.lot) && (
                              <div className="flex flex-wrap gap-4 mb-4 p-3 bg-slate-50 rounded-xl border border-slate-100">
                                {incident.format && (
                                  <div className="flex items-center gap-2">
                                    <Package className="w-3 h-3 text-blue-500" />
                                    <span className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">
                                      {incident.format.name}
                                    </span>
                                  </div>
                                )}
                                {incident.lot && (
                                  <div className="flex items-center gap-2">
                                    <Hash className="w-3 h-3 text-indigo-500" />
                                    <span className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">
                                      {incident.lot.lot_number}
                                    </span>
                                  </div>
                                )}
                              </div>
                            )}

                            {incident.notes && (
                              <div className="flex gap-2 p-3 bg-blue-50 rounded-xl">
                                <MessageSquare className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                                <p className="text-xs text-blue-700 font-medium">{incident.notes}</p>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="py-20 bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-400">
                        <AlertTriangle className="w-12 h-12 mb-4 opacity-20" />
                        <p className="font-bold uppercase tracking-widest text-xs">No hay incidencias registradas</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div key="produccion" className="min-h-full p-8">
                    <div className="flex items-center justify-between mb-8">
                      <h3 className="text-sm font-black uppercase tracking-widest text-slate-900 flex items-center gap-2">
                        <Layers className="w-4 h-4 text-blue-500" />
                        Desglose por Actividad
                      </h3>
                      <button 
                        onClick={() => selectedShift && Promise.all([loadLogs(selectedShift.id), loadIncidents(selectedShift.id)])}
                        className="p-2 text-slate-400 hover:text-blue-600 transition-colors"
                        title="Actualizar producción"
                      >
                        <History className={cn("w-4 h-4", (isLoadingLogs || isLoadingIncidents) && "animate-spin")} />
                      </button>
                    </div>

                    {activitiesBreakdown.length > 0 ? (
                      <div className="space-y-12">
                        {/* Activities Breakdown */}
                        <div>
                          <div className="flex items-center justify-between mb-6">
                            <h3 className="text-sm font-black uppercase tracking-widest text-slate-900 flex items-center gap-2">
                              <Layers className="w-4 h-4 text-blue-500" />
                              Desglose por Actividad
                            </h3>
                          </div>
                          <div className="space-y-6">
                            {activitiesBreakdown.map((activity) => (
                              <div key={activity.id} className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
                                {/* Activity Header */}
                                <div className="p-5 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
                                  <div className="flex items-center gap-4">
                                    <div className={cn(
                                      "w-10 h-10 rounded-xl flex items-center justify-center shadow-sm",
                                      activity.is_open ? "bg-blue-500 text-white animate-pulse" : "bg-white text-slate-400 border border-slate-200"
                                    )}>
                                      <Play className="w-5 h-5" />
                                    </div>
                                    <div>
                                      <div className="flex items-center gap-2">
                                        <h4 className="font-black text-slate-900 uppercase tracking-tight">
                                          {activity.format?.name || 'Formato no definido'}
                                        </h4>
                                        {activity.is_open && (
                                          <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-[8px] font-black uppercase tracking-widest rounded-full">
                                            Abierta
                                          </span>
                                        )}
                                      </div>
                                      <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                                        Lote: {activity.lot?.lot_number || 'N/A'}
                                      </p>
                                    </div>
                                  </div>
                                  <div className="text-right">
                                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Intervalo</p>
                                    <p className="text-xs font-bold text-slate-700">
                                      {new Date(activity.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {activity.end_time ? new Date(activity.end_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Ahora'}
                                    </p>
                                  </div>
                                </div>

                                {/* Activity Metrics */}
                                <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-slate-100 border-b border-slate-100">
                                  <div className="p-4">
                                    <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-1">Duración Total</p>
                                    <p className="text-sm font-black text-slate-900">{formatDuration(activity.total_duration)}</p>
                                  </div>
                                  <div className="p-4">
                                    <p className="text-[9px] font-black uppercase tracking-widest text-blue-500 mb-1">T. Espera</p>
                                    <p className="text-sm font-black text-blue-600">{formatDuration(activity.wait_time)}</p>
                                  </div>
                                  <div className="p-4">
                                    <p className="text-[9px] font-black uppercase tracking-widest text-red-500 mb-1">T. Avería</p>
                                    <p className="text-sm font-black text-red-600">{formatDuration(activity.breakdown_time)}</p>
                                  </div>
                                  <div className="p-4 bg-emerald-50/30">
                                    <p className="text-[9px] font-black uppercase tracking-widest text-emerald-600 mb-1">T. Productivo</p>
                                    <p className="text-sm font-black text-emerald-700">{formatDuration(activity.productive_time)}</p>
                                  </div>
                                </div>

                                {/* Cost Data */}
                                {!activity.is_open && (
                                  <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-slate-100 border-b border-slate-100 bg-indigo-50/20">
                                    <div className="p-4">
                                      <p className="text-[9px] font-black uppercase tracking-widest text-indigo-400 mb-1">Coste M.O.</p>
                                      <p className="text-sm font-black text-indigo-900">{activity.costs.laborCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €</p>
                                    </div>
                                    <div className="p-4">
                                      <p className="text-[9px] font-black uppercase tracking-widest text-indigo-400 mb-1">Coste Aux.</p>
                                      <p className="text-sm font-black text-indigo-900">{activity.costs.auxiliaryCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €</p>
                                    </div>
                                    <div className="p-4">
                                      <p className="text-[9px] font-black uppercase tracking-widest text-indigo-600 mb-1">Coste Total</p>
                                      <p className="text-sm font-black text-indigo-700">{activity.costs.totalCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €</p>
                                    </div>
                                    <div className="p-4 bg-indigo-100/30">
                                      <p className="text-[9px] font-black uppercase tracking-widest text-indigo-700 mb-1">Coste Unitario</p>
                                      <p className="text-sm font-black text-indigo-800">{activity.costs.unitCost.toLocaleString(undefined, { minimumFractionDigits: 4, maximumFractionDigits: 4 })} €/UD</p>
                                    </div>
                                  </div>
                                )}

                                {/* Production Data */}
                                {!activity.is_open && (
                                  <div className="grid grid-cols-2 divide-x divide-slate-100 border-b border-slate-100 bg-slate-50/50">
                                    <div className="p-4">
                                      <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-1">Unidades Producidas</p>
                                      <p className="text-sm font-black text-slate-900">{activity.produced_units?.toLocaleString() || 0} UDS</p>
                                    </div>
                                    <div className="p-4">
                                      <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-1">Kilos Producidos</p>
                                      <p className="text-sm font-black text-slate-900">{activity.produced_kg?.toLocaleString() || 0} KG</p>
                                    </div>
                                  </div>
                                )}

                                {/* Activity Footer / Tags */}
                                <div className="px-5 py-3 bg-white flex items-center gap-4">
                                  <div className="flex items-center gap-1.5">
                                    <Package className="w-3 h-3 text-slate-300" />
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                                      {activity.format?.code || 'S/C'}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    <Hash className="w-3 h-3 text-slate-300" />
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                                      {activity.lot?.lot_number || 'S/L'}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Productivity by Format */}
                        <div>
                          <h3 className="text-sm font-black uppercase tracking-widest text-slate-900 flex items-center gap-2 mb-6">
                            <BarChart3 className="w-4 h-4 text-indigo-500" />
                            Productividad por Formato
                          </h3>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {formatProductivity.map((item, idx) => (
                              <div key={idx} className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6">
                                <div className="flex items-center gap-3 mb-6">
                                  <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
                                    <Package className="w-5 h-5" />
                                  </div>
                                  <div>
                                    <h4 className="font-black text-slate-900 uppercase tracking-tight leading-none mb-1">
                                      {item.format_name}
                                    </h4>
                                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                                      Código: {item.format_code}
                                    </p>
                                  </div>
                                </div>

                                <div className="space-y-4">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Tiempo Total</span>
                                    <span className="text-sm font-bold text-slate-700">{formatDuration(item.total_duration)}</span>
                                  </div>
                                  <div className="flex items-center justify-between">
                                    <span className="text-[10px] font-black uppercase tracking-widest text-blue-500">Espera</span>
                                    <span className="text-sm font-bold text-blue-600">{formatDuration(item.wait_time)}</span>
                                  </div>
                                  <div className="flex items-center justify-between">
                                    <span className="text-[10px] font-black uppercase tracking-widest text-red-500">Avería</span>
                                    <span className="text-sm font-bold text-red-600">{formatDuration(item.breakdown_time)}</span>
                                  </div>
                                  <div className="pt-4 border-t border-slate-100 space-y-3">
                                    <div className="flex items-center justify-between">
                                      <span className="text-[10px] font-black uppercase tracking-widest text-emerald-600">Productivo Neto</span>
                                      <span className="text-lg font-black text-emerald-700">{formatDuration(item.productive_time)}</span>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4 pt-2">
                                      <div className="bg-slate-50 p-2 rounded-xl">
                                        <p className="text-[8px] font-black uppercase tracking-widest text-slate-400 mb-0.5">Unidades</p>
                                        <p className="text-xs font-black text-slate-700">{item.produced_units.toLocaleString()} UDS</p>
                                      </div>
                                      <div className="bg-slate-50 p-2 rounded-xl">
                                        <p className="text-[8px] font-black uppercase tracking-widest text-slate-400 mb-0.5">Kilos</p>
                                        <p className="text-xs font-black text-slate-700">{item.produced_kg.toLocaleString()} KG</p>
                                      </div>
                                    </div>
                                    <div className="grid grid-cols-3 gap-2 pt-2">
                                      <div className="bg-indigo-50 p-2 rounded-xl">
                                        <p className="text-[7px] font-black uppercase tracking-widest text-indigo-400 mb-0.5">M.O.</p>
                                        <p className="text-[10px] font-black text-indigo-700">{(item as any).labor_cost.toLocaleString(undefined, { maximumFractionDigits: 0 })}€</p>
                                      </div>
                                      <div className="bg-indigo-50 p-2 rounded-xl">
                                        <p className="text-[7px] font-black uppercase tracking-widest text-indigo-400 mb-0.5">Aux.</p>
                                        <p className="text-[10px] font-black text-indigo-700">{(item as any).auxiliary_cost.toLocaleString(undefined, { maximumFractionDigits: 0 })}€</p>
                                      </div>
                                      <div className="bg-indigo-100 p-2 rounded-xl">
                                        <p className="text-[7px] font-black uppercase tracking-widest text-indigo-600 mb-0.5">Total</p>
                                        <p className="text-[10px] font-black text-indigo-800">{(item as any).total_cost.toLocaleString(undefined, { maximumFractionDigits: 0 })}€</p>
                                      </div>
                                    </div>
                                    <div className="bg-indigo-600 p-2 rounded-xl mt-2">
                                      <p className="text-[7px] font-black uppercase tracking-widest text-white/60 mb-0.5 text-center">Coste Unitario Medio</p>
                                      <p className="text-xs font-black text-white text-center">
                                        {item.produced_units > 0 
                                          ? ((item as any).total_cost / item.produced_units).toLocaleString(undefined, { minimumFractionDigits: 4, maximumFractionDigits: 4 }) 
                                          : '0.0000'} €/UD
                                      </p>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="py-20 bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-400">
                        <Layers className="w-12 h-12 mb-4 opacity-20" />
                        <p className="font-bold uppercase tracking-widest text-xs">No hay actividades registradas</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Event Registration Modal */}
      <AnimatePresence>
        {isEventModalOpen && selectedEventType && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-6 bg-slate-900 text-white flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <History className="w-5 h-5 text-blue-400" />
                  <h2 className="text-lg font-bold uppercase tracking-widest">{selectedEventType}</h2>
                </div>
                <button onClick={() => setIsEventModalOpen(false)} className="p-2 hover:bg-white/10 rounded-full">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleRegisterEvent} className="p-8 space-y-6">
                {selectedEventType === 'Inicio de actividad' && (
                  <>
                    <div className="space-y-2">
                      <label className="text-xs font-black uppercase tracking-widest text-slate-500">
                        Formato Activo (Obligatorio)
                      </label>
                      <select 
                        name="format_id" 
                        required 
                        className="w-full px-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 text-lg font-bold"
                      >
                        <option value="">Seleccionar formato...</option>
                        {formats.map(f => (
                          <option key={f.id} value={f.id}>{f.code} - {f.name}</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-black uppercase tracking-widest text-slate-500">
                        Lote de Inicio (Opcional)
                      </label>
                      <select 
                        name="lot_id" 
                        className="w-full px-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 text-lg font-bold"
                      >
                        <option value="">Seleccionar lote...</option>
                        {lots.map(l => (
                          <option key={l.id} value={l.id}>{l.lot_number} - {l.product_name}</option>
                        ))}
                      </select>
                    </div>
                  </>
                )}

                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-slate-500">Notas (Opcional)</label>
                  <textarea 
                    name="notes" 
                    rows={3}
                    placeholder="Añadir observaciones..."
                    className="w-full px-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 font-bold"
                  />
                </div>

                <div className="pt-4 flex gap-4">
                  <button
                    type="button"
                    onClick={() => setIsEventModalOpen(false)}
                    className="flex-1 py-5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-2xl font-bold uppercase tracking-widest transition-all"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isRegisteringEvent}
                    className="flex-1 py-5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-2xl font-bold uppercase tracking-widest transition-all shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2"
                  >
                    {isRegisteringEvent && <Loader2 className="w-5 h-5 animate-spin" />}
                    {isRegisteringEvent ? 'Registrando...' : 'Registrar Evento'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Cause Selection Modal */}
      <AnimatePresence>
        {isCauseModalOpen && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-white rounded-[40px] w-full max-w-2xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col"
            >
              <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                <div>
                  <h2 className="text-xl font-black text-slate-800 uppercase tracking-tight flex items-center gap-3">
                    <AlertTriangle className={cn("w-6 h-6", selectedEventType === 'Inicio de avería' ? "text-red-500" : "text-amber-500")} />
                    Seleccionar Causa
                  </h2>
                  <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest mt-1">
                    {selectedEventType}
                  </p>
                </div>
                <button 
                  onClick={() => {
                    setIsCauseModalOpen(false);
                    setSelectedEventType(null);
                  }}
                  className="p-3 hover:bg-white rounded-2xl transition-all text-slate-400 hover:text-slate-600 shadow-sm"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="flex-grow overflow-y-auto p-8">
                <div className="mb-8 space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 px-2">Notas adicionales (Opcional)</label>
                  <textarea
                    value={incidentNotes}
                    onChange={(e) => setIncidentNotes(e.target.value)}
                    placeholder="Añadir detalles sobre la incidencia..."
                    className="w-full px-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 font-bold text-sm"
                    rows={2}
                  />
                </div>

                {isLoadingCauses ? (
                  <div className="flex flex-col items-center justify-center py-20 text-slate-400">
                    <Loader2 className="w-12 h-12 animate-spin mb-4 text-blue-500" />
                    <p className="font-bold uppercase tracking-widest text-xs">Cargando causas...</p>
                  </div>
                ) : incidentCauses.length > 0 ? (
                  <div className="space-y-8">
                    {/* Group by category */}
                    {Array.from(new Set(incidentCauses.map(c => c.category))).map(category => (
                      <div key={category} className="space-y-3">
                        <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400 px-2 flex items-center gap-2">
                          <ChevronRight className="w-3 h-3" />
                          {category}
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {incidentCauses.filter(c => c.category === category).map(cause => (
                            <button
                              key={cause.id}
                              onClick={() => handleConfirmIncidentWithCause(cause)}
                              disabled={isRegisteringEvent}
                              className="group flex items-center gap-4 p-4 bg-slate-50 hover:bg-blue-600 rounded-2xl border border-slate-100 transition-all text-left active:scale-95 disabled:opacity-50 disabled:active:scale-100"
                            >
                              <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-blue-600 group-hover:bg-blue-500 group-hover:text-white transition-colors shadow-sm">
                                <AlertCircle className="w-5 h-5" />
                              </div>
                              <div className="flex-grow">
                                <p className="text-sm font-bold text-slate-700 group-hover:text-white transition-colors leading-tight">
                                  {cause.cause}
                                </p>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-20 bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-400">
                    <AlertTriangle className="w-12 h-12 mb-4 opacity-20" />
                    <p className="font-bold uppercase tracking-widest text-xs">No hay causas configuradas</p>
                  </div>
                )}
              </div>

              <div className="p-8 bg-slate-50 border-t border-slate-100">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">
                  Selecciona una causa para registrar la incidencia
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Fin de Actividad Selection Modal */}
      <AnimatePresence>
        {isFinActividadModalOpen && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-white rounded-[40px] w-full max-w-2xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col"
            >
              <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                <div>
                  <h2 className="text-xl font-black text-slate-800 uppercase tracking-tight flex items-center gap-3">
                    <Square className="w-6 h-6 text-slate-700" />
                    Finalizar Actividad
                  </h2>
                  <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest mt-1">
                    Selecciona la actividad que deseas cerrar
                  </p>
                </div>
                <button 
                  onClick={() => {
                    setIsFinActividadModalOpen(false);
                    setOpenActivities([]);
                    setSelectedEventType(null);
                  }}
                  className="p-3 hover:bg-white rounded-2xl transition-all text-slate-400 hover:text-slate-600 shadow-sm"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="flex-grow overflow-y-auto p-8">
                <div className="space-y-4">
                  {openActivities.map((startLog) => (
                    <button
                      key={startLog.id}
                      onClick={() => handleConfirmFinActividad(startLog)}
                      disabled={isRegisteringEvent}
                      className="w-full group flex flex-col gap-3 p-6 bg-slate-50 hover:bg-slate-700 rounded-3xl border border-slate-100 transition-all text-left active:scale-95 disabled:opacity-50 disabled:active:scale-100"
                    >
                      <div className="flex justify-between items-start w-full">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-slate-600 group-hover:bg-slate-600 group-hover:text-white transition-colors shadow-sm">
                            <Play className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 group-hover:text-slate-200 transition-colors">
                              Iniciada a las {new Date(startLog.event_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </p>
                            <p className="text-lg font-black text-slate-800 group-hover:text-white transition-colors uppercase tracking-tight">
                              {startLog.format?.name || 'Sin formato'}
                            </p>
                          </div>
                        </div>
                        {startLog.lot && (
                          <div className="px-3 py-1 bg-white rounded-lg text-[10px] font-black uppercase tracking-widest text-indigo-600 shadow-sm group-hover:bg-slate-600 group-hover:text-white transition-colors">
                            Lote: {startLog.lot.lot_number}
                          </div>
                        )}
                      </div>
                      {startLog.notes && (
                        <p className="text-sm text-slate-500 italic group-hover:text-slate-300 transition-colors pl-13">
                          "{startLog.notes}"
                        </p>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-8 bg-slate-50 border-t border-slate-100">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">
                  Al confirmar se registrará el fin de la actividad seleccionada
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Production Data Entry Modal */}
      <AnimatePresence>
        {isProductionDataModalOpen && activityToClose && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-white rounded-[40px] w-full max-w-lg overflow-hidden shadow-2xl flex flex-col"
            >
              <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                <div>
                  <h2 className="text-xl font-black text-slate-800 uppercase tracking-tight flex items-center gap-3">
                    <BarChart3 className="w-6 h-6 text-indigo-500" />
                    Datos de Producción
                  </h2>
                  <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest mt-1">
                    Registra la salida de la actividad finalizada
                  </p>
                </div>
                <button 
                  onClick={() => {
                    setIsProductionDataModalOpen(false);
                    setActivityToClose(null);
                  }}
                  className="p-3 hover:bg-white rounded-2xl transition-all text-slate-400 hover:text-slate-600 shadow-sm"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                const units = parseInt(formData.get('units') as string) || 0;
                const kgStr = formData.get('kg') as string;
                const kg = kgStr ? parseFloat(kgStr) : null;
                const notes = formData.get('notes') as string || '';
                
                console.log('--- [DEBUG] Submitting production data ---', { units, kg, notes });
                handleFinalizeActivity(units, kg, notes);
              }} className="p-8 space-y-6">
                <div className="bg-indigo-50/50 p-4 rounded-2xl border border-indigo-100 mb-2">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center text-indigo-600 shadow-sm">
                      <Package className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-widest text-indigo-400">Actividad</p>
                      <p className="text-sm font-black text-indigo-900 uppercase tracking-tight">
                        {activityToClose.log.format?.name || 'Sin formato'} - {activityToClose.log.lot?.lot_number || 'Sin lote'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 ml-1">
                      Unidades Producidas <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        name="units"
                        required
                        min="0"
                        placeholder="Ej: 5000"
                        className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-6 py-4 font-bold text-slate-700 focus:outline-none focus:border-indigo-500 transition-all placeholder:text-slate-300"
                      />
                      <div className="absolute right-6 top-1/2 -translate-y-1/2 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                        UDS
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 ml-1">
                      Kilos Producidos (Opcional)
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        name="kg"
                        step="0.01"
                        min="0"
                        placeholder="Ej: 125.5"
                        className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-6 py-4 font-bold text-slate-700 focus:outline-none focus:border-indigo-500 transition-all placeholder:text-slate-300"
                      />
                      <div className="absolute right-6 top-1/2 -translate-y-1/2 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                        KG
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 ml-1">
                      Notas / Observaciones
                    </label>
                    <textarea
                      name="notes"
                      rows={3}
                      placeholder="Alguna observación sobre la producción..."
                      className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-6 py-4 font-bold text-slate-700 focus:outline-none focus:border-indigo-500 transition-all placeholder:text-slate-300 resize-none"
                    ></textarea>
                  </div>
                </div>

                <div className="pt-4">
                  <button
                    type="submit"
                    disabled={isRegisteringEvent}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-black uppercase tracking-widest py-5 rounded-3xl shadow-lg shadow-indigo-200 transition-all active:scale-95 flex items-center justify-center gap-3 disabled:opacity-50 disabled:active:scale-100"
                  >
                    {isRegisteringEvent ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <>
                        <CheckCircle2 className="w-5 h-5" />
                        Finalizar y Guardar
                      </>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Close Incident Selection Modal */}
      <AnimatePresence>
        {isCloseIncidentModalOpen && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-white rounded-[40px] w-full max-w-2xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col"
            >
              <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                <div>
                  <h2 className="text-xl font-black text-slate-800 uppercase tracking-tight flex items-center gap-3">
                    <CheckCircle2 className={cn("w-6 h-6", selectedEventType === 'Fin de avería' ? "text-emerald-500" : "text-blue-500")} />
                    {selectedEventType === 'Fin de avería' ? 'Cerrar Avería' : 'Cerrar Espera'}
                  </h2>
                  <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest mt-1">
                    Selecciona la {selectedEventType === 'Fin de avería' ? 'avería' : 'espera'} que deseas finalizar
                  </p>
                </div>
                <button 
                  onClick={() => {
                    setIsCloseIncidentModalOpen(false);
                    setSelectedEventType(null);
                    setOpenIncidentsToClose([]);
                  }}
                  className="p-3 hover:bg-white rounded-2xl transition-all text-slate-400 hover:text-slate-600 shadow-sm"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="flex-grow overflow-y-auto p-8">
                <div className="space-y-4">
                  {openIncidentsToClose.map((incident) => (
                    <button
                      key={incident.id}
                      onClick={() => handleConfirmCloseIncident(incident)}
                      disabled={isRegisteringEvent}
                      className="w-full group flex flex-col gap-3 p-6 bg-slate-50 hover:bg-emerald-600 rounded-3xl border border-slate-100 transition-all text-left active:scale-95 disabled:opacity-50 disabled:active:scale-100"
                    >
                      <div className="flex justify-between items-start w-full">
                        <div className="flex items-center gap-3">
                          <div className={cn(
                            "w-10 h-10 bg-white rounded-xl flex items-center justify-center transition-colors shadow-sm",
                            selectedEventType === 'Fin de avería' ? "text-emerald-600 group-hover:bg-emerald-500 group-hover:text-white" : "text-blue-600 group-hover:bg-blue-500 group-hover:text-white"
                          )}>
                            <Clock className="w-5 h-5" />
                          </div>
                          <div>
                            <p className={cn(
                              "text-[10px] font-black uppercase tracking-widest transition-colors",
                              selectedEventType === 'Fin de avería' ? "text-slate-400 group-hover:text-emerald-200" : "text-slate-400 group-hover:text-blue-200"
                            )}>
                              Inicio: {new Date(incident.started_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </p>
                            <p className="text-sm font-black text-slate-800 group-hover:text-white transition-colors uppercase tracking-tight">
                              {incident.cause_category}
                            </p>
                          </div>
                        </div>
                        <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-white transition-colors" />
                      </div>
                      
                      <div className="pl-13">
                        <p className={cn(
                          "text-sm font-bold transition-colors",
                          selectedEventType === 'Fin de avería' ? "text-slate-600 group-hover:text-emerald-50" : "text-slate-600 group-hover:text-blue-50"
                        )}>
                          {incident.cause}
                        </p>
                        {incident.notes && (
                          <div className={cn(
                            "mt-2 flex gap-2 items-start bg-white/50 p-2 rounded-lg transition-colors",
                            selectedEventType === 'Fin de avería' ? "group-hover:bg-emerald-500/30" : "group-hover:bg-blue-500/30"
                          )}>
                            <MessageSquare className={cn(
                              "w-3 h-3 mt-0.5",
                              selectedEventType === 'Fin de avería' ? "text-slate-400 group-hover:text-emerald-100" : "text-slate-400 group-hover:text-blue-100"
                            )} />
                            <p className={cn(
                              "text-[10px] font-medium",
                              selectedEventType === 'Fin de avería' ? "text-slate-500 group-hover:text-emerald-50" : "text-slate-500 group-hover:text-blue-50"
                            )}>
                              {incident.notes}
                            </p>
                          </div>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-8 bg-slate-50 border-t border-slate-100">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">
                  Al seleccionar una {selectedEventType === 'Fin de avería' ? 'avería' : 'espera'} se registrará su hora de fin automáticamente
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Close Shift Modal */}
      <AnimatePresence>
        {isCloseShiftModalOpen && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-8 text-center">
                <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Power className="w-10 h-10 text-red-600" />
                </div>
                <h3 className="text-2xl font-black text-slate-900 uppercase tracking-tight mb-2">¿Cerrar Turno?</h3>
                <p className="text-slate-500 font-medium leading-relaxed">
                  Esta acción finalizará el turno actual. No podrás registrar más eventos ni realizar cambios en el personal asignado.
                </p>
              </div>
              <div className="p-6 bg-slate-50 flex gap-3">
                <button
                  onClick={() => {
                    console.log('--- [DEBUG] Cerrar turno cancelled by user ---');
                    setIsCloseShiftModalOpen(false);
                  }}
                  className="flex-1 px-6 py-4 bg-white border-2 border-slate-200 text-slate-600 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-slate-50 transition-all active:scale-95"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleConfirmCloseShift}
                  className="flex-1 px-6 py-4 bg-red-600 text-white rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-red-700 transition-all active:scale-95 shadow-lg shadow-red-500/20"
                >
                  Confirmar Cierre
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
