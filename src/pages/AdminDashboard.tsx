import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, 
  Layers, 
  Box, 
  Package, 
  Plus, 
  Edit2, 
  Trash2, 
  Loader2, 
  AlertCircle,
  CheckCircle2,
  Search,
  X,
  FileText,
  Upload,
  Download,
  AlertTriangle
} from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { Worker, Line, Format, Auxiliary, LevelConfig, FormatMaterial, IncidentCause } from '@/src/types';
import { MasterDataService } from '@/src/services/masterDataService';
import { FormatMaterialsService } from '@/src/services/formatMaterialsService';
import Header from '@/src/components/Header';
import HelpModal from '@/src/components/HelpModal';

type AdminTab = 'workers' | 'lines' | 'formats' | 'auxiliaries' | 'incident_causes';

interface AdminDashboardProps {
  level: LevelConfig;
  onBack: () => void;
  onLogout: () => void;
}

export default function AdminDashboard({ level, onBack, onLogout }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('workers');
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  // Data states
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [lines, setLines] = useState<Line[]>([]);
  const [formats, setFormats] = useState<Format[]>([]);
  const [auxiliaries, setAuxiliaries] = useState<Auxiliary[]>([]);
  const [incidentCauses, setIncidentCauses] = useState<IncidentCause[]>([]);

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);

  // Format Detail states
  const [selectedFormat, setSelectedFormat] = useState<Format | null>(null);
  const [formatMaterials, setFormatMaterials] = useState<FormatMaterial[]>([]);
  const [isLoadingMaterials, setIsLoadingMaterials] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const fetchData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      switch (activeTab) {
        case 'workers':
          const w = await MasterDataService.getWorkers();
          setWorkers(w);
          break;
        case 'lines':
          const l = await MasterDataService.getLines();
          setLines(l);
          break;
        case 'formats':
          const f = await MasterDataService.getFormats();
          setFormats(f);
          break;
        case 'auxiliaries':
          const a = await MasterDataService.getAuxiliaries();
          setAuxiliaries(a);
          break;
        case 'incident_causes':
          const ic = await MasterDataService.getIncidentCauses();
          setIncidentCauses(ic);
          break;
      }
    } catch (err: any) {
      console.error('Error fetching data:', err);
      setError('Error al cargar los datos. Por favor, intente de nuevo.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('¿Está seguro de que desea eliminar este registro?')) return;
    
    setIsDeleting(id);
    try {
      switch (activeTab) {
        case 'workers': await MasterDataService.deleteWorker(id); break;
        case 'lines': await MasterDataService.deleteLine(id); break;
        case 'formats': await MasterDataService.deleteFormat(id); break;
        case 'auxiliaries': await MasterDataService.deleteAuxiliary(id); break;
        case 'incident_causes': await MasterDataService.deleteIncidentCause(id); break;
      }
      fetchData();
    } catch (err) {
      alert('Error al eliminar el registro.');
    } finally {
      setIsDeleting(null);
    }
  };

  const handleSave = async (formData: any) => {
    try {
      if (editingItem) {
        // Update
        switch (activeTab) {
          case 'workers': await MasterDataService.updateWorker(editingItem.id, formData); break;
          case 'lines': await MasterDataService.updateLine(editingItem.id, formData); break;
          case 'formats': await MasterDataService.updateFormat(editingItem.id, formData); break;
          case 'auxiliaries': await MasterDataService.updateAuxiliary(editingItem.id, formData); break;
          case 'incident_causes': await MasterDataService.updateIncidentCause(editingItem.id, formData); break;
        }
      } else {
        // Create
        switch (activeTab) {
          case 'workers': await MasterDataService.createWorker(formData); break;
          case 'lines': await MasterDataService.createLine(formData); break;
          case 'formats': await MasterDataService.createFormat(formData); break;
          case 'auxiliaries': await MasterDataService.createAuxiliary(formData); break;
          case 'incident_causes': await MasterDataService.createIncidentCause(formData); break;
        }
      }
      setIsModalOpen(false);
      setEditingItem(null);
      fetchData();
    } catch (err) {
      alert('Error al guardar los datos.');
    }
  };

  const handleFormatClick = async (format: Format) => {
    setSelectedFormat(format);
    setIsDetailModalOpen(true);
    setIsLoadingMaterials(true);
    try {
      const materials = await FormatMaterialsService.getMaterialsByFormat(format.code);
      setFormatMaterials(materials);
    } catch (err) {
      console.error('Error loading materials:', err);
    } finally {
      setIsLoadingMaterials(false);
    }
  };

  const tabs = [
    { id: 'workers', label: 'Trabajadores', icon: Users },
    { id: 'lines', label: 'Líneas', icon: Layers },
    { id: 'formats', label: 'Formatos', icon: Package },
    { id: 'auxiliaries', label: 'Auxiliares', icon: Box },
    { id: 'incident_causes', label: 'Causas', icon: AlertTriangle },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Header level={level} onBack={onBack} onHelp={() => setIsHelpOpen(true)} />

      <main className="flex-grow p-6 md:p-10 max-w-7xl mx-auto w-full">
        {/* Submenu Tabs */}
        <div className="flex flex-wrap gap-2 mb-8 bg-white p-2 rounded-2xl shadow-sm border border-slate-200">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as AdminTab)}
              className={cn(
                "flex items-center gap-3 px-6 py-3 rounded-xl font-bold uppercase tracking-widest transition-all",
                activeTab === tab.id 
                  ? "bg-slate-900 text-white shadow-lg" 
                  : "text-slate-500 hover:bg-slate-100"
              )}
            >
              <tab.icon className="w-5 h-5" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content Area */}
        <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
          {/* Table Header Controls */}
          <div className="p-6 border-bottom border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50/50">
            <div className="relative flex-grow max-w-md">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input 
                type="text"
                placeholder={`Buscar en ${tabs.find(t => t.id === activeTab)?.label.toLowerCase()}...`}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
              />
            </div>
            <div className="flex items-center gap-2">
              <button 
                onClick={() => alert('Funcionalidad de descarga de plantilla preparada para implementación futura.')}
                className="flex items-center justify-center gap-2 px-4 py-3 bg-white border border-slate-200 text-slate-600 rounded-xl font-bold uppercase tracking-widest text-[10px] hover:bg-slate-50 transition-all"
                title="Descargar Plantilla CSV"
              >
                <Download className="w-4 h-4" />
                Plantilla
              </button>
              <button 
                onClick={() => alert('Funcionalidad de importación CSV preparada para implementación futura.')}
                className="flex items-center justify-center gap-2 px-4 py-3 bg-white border border-slate-200 text-slate-600 rounded-xl font-bold uppercase tracking-widest text-[10px] hover:bg-slate-50 transition-all"
                title="Importar desde CSV"
              >
                <Upload className="w-4 h-4" />
                Importar
              </button>
              <button 
                onClick={() => {
                  setEditingItem(null);
                  setIsModalOpen(true);
                }}
                className="flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold uppercase tracking-widest transition-all shadow-lg shadow-blue-500/20"
              >
                <Plus className="w-5 h-5" />
                Nuevo {tabs.find(t => t.id === activeTab)?.label.slice(0, -1)}
              </button>
            </div>
          </div>

          {/* Table Container */}
          <div className="overflow-x-auto">
            {isLoading ? (
              <div className="py-20 flex flex-col items-center justify-center text-slate-400">
                <Loader2 className="w-10 h-10 animate-spin mb-4 text-blue-500" />
                <p className="font-bold uppercase tracking-widest">Cargando datos...</p>
              </div>
            ) : error ? (
              <div className="py-20 flex flex-col items-center justify-center text-red-500">
                <AlertCircle className="w-10 h-10 mb-4" />
                <p className="font-bold uppercase tracking-widest">{error}</p>
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-y border-slate-100">
                    {activeTab === 'workers' && (
                      <>
                        <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-slate-500">Cód.</th>
                        <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-slate-500">Nombre Completo</th>
                        <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-slate-500">Puesto</th>
                        <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-slate-500">Coste/Hora</th>
                        <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-slate-500">Estado</th>
                      </>
                    )}
                    {activeTab === 'lines' && (
                      <>
                        <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-slate-500">Código</th>
                        <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-slate-500">Nombre</th>
                        <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-slate-500">Proceso</th>
                        <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-slate-500">Área</th>
                        <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-slate-500">Estado</th>
                      </>
                    )}
                    {activeTab === 'formats' && (
                      <>
                        <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-slate-500">Código</th>
                        <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-slate-500">Nombre</th>
                        <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-slate-500">Familia</th>
                        <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-slate-500">Peso Unit.</th>
                        <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-slate-500">Estado</th>
                      </>
                    )}
                    {activeTab === 'auxiliaries' && (
                      <>
                        <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-slate-500">Código</th>
                        <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-slate-500">Nombre</th>
                        <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-slate-500">U. Medida</th>
                        <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-slate-500">Coste Unit.</th>
                        <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-slate-500">Estado</th>
                      </>
                    )}
                    {activeTab === 'incident_causes' && (
                      <>
                        <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-slate-500">Tipo</th>
                        <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-slate-500">Categoría</th>
                        <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-slate-500">Causa</th>
                        <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-slate-500">Estado</th>
                      </>
                    )}
                    <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-slate-500 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {/* Render rows based on activeTab */}
                  {renderTableRows()}
                </tbody>
              </table>
            )}
            
            {!isLoading && !error && getFilteredData().length === 0 && (
              <div className="py-20 flex flex-col items-center justify-center text-slate-400">
                <Package className="w-12 h-12 mb-4 opacity-20" />
                <p className="font-bold uppercase tracking-widest">No se encontraron registros</p>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* CRUD Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-6 bg-slate-900 text-white flex justify-between items-center">
                <h2 className="text-xl font-bold uppercase tracking-widest">
                  {editingItem ? 'Editar' : 'Nuevo'} {tabs.find(t => t.id === activeTab)?.label.slice(0, -1)}
                </h2>
                <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                  <Plus className="w-6 h-6 rotate-45" />
                </button>
              </div>
              
              <form onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                const data: any = {};
                formData.forEach((value, key) => {
                  if (key === 'hourly_cost' || key === 'unit_weight' || key === 'unit_cost') {
                    data[key] = parseFloat(value as string);
                  } else if (key === 'is_active') {
                    // Handled below
                  } else {
                    data[key] = value;
                  }
                });
                
                // Handle checkbox separately as it's not in formData if unchecked
                data.is_active = formData.get('is_active') === 'on';
                
                handleSave(data);
              }} className="p-8 space-y-6">
                {renderFormFields()}
                
                <div className="pt-4 flex gap-4">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 py-4 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl font-bold uppercase tracking-widest transition-all"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold uppercase tracking-widest transition-all shadow-lg shadow-blue-500/20"
                  >
                    Guardar
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Format Detail Modal */}
      <AnimatePresence>
        {isDetailModalOpen && selectedFormat && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="w-full max-w-4xl bg-white rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-6 bg-slate-900 text-white flex justify-between items-center">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center">
                    <Package className="w-6 h-6 text-blue-400" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold uppercase tracking-widest">Detalle de Formato</h2>
                    <p className="text-slate-400 text-xs font-bold tracking-widest uppercase">
                      {selectedFormat.code} - {selectedFormat.name}
                    </p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsDetailModalOpen(false)} 
                  className="p-2 hover:bg-white/10 rounded-full transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="p-8">
                <div className="grid grid-cols-3 gap-6 mb-8">
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Familia</p>
                    <p className="font-bold text-slate-700">{selectedFormat.family}</p>
                  </div>
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Peso Unitario</p>
                    <p className="font-bold text-slate-700">{selectedFormat.unit_weight} kg</p>
                  </div>
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Estado</p>
                    <span className={cn(
                      "inline-block px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest",
                      selectedFormat.is_active ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
                    )}>
                      {selectedFormat.is_active ? 'Activo' : 'Inactivo'}
                    </span>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-black uppercase tracking-widest text-slate-900 flex items-center gap-2">
                      <Layers className="w-4 h-4 text-blue-500" />
                      Escandallo de Materiales
                    </h3>
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => alert('Funcionalidad de descarga de plantilla para materiales preparada para implementación futura.')}
                        className="flex items-center justify-center gap-2 px-3 py-2 bg-white border border-slate-200 text-slate-600 rounded-lg font-bold uppercase tracking-widest text-[9px] hover:bg-slate-50 transition-all"
                        title="Descargar Plantilla CSV de Materiales"
                      >
                        <Download className="w-3 h-3" />
                        Plantilla
                      </button>
                      <button 
                        onClick={() => alert('Funcionalidad de importación CSV de materiales preparada para implementación futura.')}
                        className="flex items-center justify-center gap-2 px-3 py-2 bg-white border border-slate-200 text-slate-600 rounded-lg font-bold uppercase tracking-widest text-[9px] hover:bg-slate-50 transition-all"
                        title="Importar Materiales desde CSV"
                      >
                        <Upload className="w-3 h-3" />
                        Importar
                      </button>
                    </div>
                  </div>
                  
                  <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200">
                          <th className="px-6 py-3 text-[10px] font-black uppercase tracking-widest text-slate-500">Material</th>
                          <th className="px-6 py-3 text-[10px] font-black uppercase tracking-widest text-slate-500">Referencia</th>
                          <th className="px-6 py-3 text-[10px] font-black uppercase tracking-widest text-slate-500 text-right">Cantidad</th>
                          <th className="px-6 py-3 text-[10px] font-black uppercase tracking-widest text-slate-500">Unidad</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {isLoadingMaterials ? (
                          <tr>
                            <td colSpan={4} className="px-6 py-12 text-center">
                              <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-blue-500" />
                              <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Cargando escandallo...</p>
                            </td>
                          </tr>
                        ) : formatMaterials.length > 0 ? (
                          formatMaterials.map((mat) => (
                            <tr key={mat.id} className="hover:bg-slate-50/50 transition-colors">
                              <td className="px-6 py-4 text-sm font-bold text-slate-700">{mat.material_name}</td>
                              <td className="px-6 py-4 text-xs font-mono text-slate-500">{mat.reference}</td>
                              <td className="px-6 py-4 text-sm font-mono font-bold text-blue-600 text-right">{mat.quantity}</td>
                              <td className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">{mat.unit}</td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={4} className="px-6 py-12 text-center">
                              <p className="text-xs font-bold uppercase tracking-widest text-slate-400">No hay materiales asociados a este formato</p>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <HelpModal
        isOpen={isHelpOpen}
        onClose={() => setIsHelpOpen(false)}
        screenCode={`admin_${activeTab}`}
      />
    </div>
  );

  function getFilteredData() {
    let data: any[] = [];
    switch (activeTab) {
      case 'workers': data = workers; break;
      case 'lines': data = lines; break;
      case 'formats': data = formats; break;
      case 'auxiliaries': data = auxiliaries; break;
      case 'incident_causes': data = incidentCauses; break;
    }

    if (!searchTerm) return data;

    const term = searchTerm.toLowerCase();
    return data.filter(item => {
      return Object.values(item).some(val => 
        String(val).toLowerCase().includes(term)
      );
    });
  }

  function renderTableRows() {
    const data = getFilteredData();
    
    return data.map((item) => (
      <tr 
        key={item.id} 
        className={cn(
          "hover:bg-slate-50/80 transition-colors group",
          activeTab === 'formats' && "cursor-pointer"
        )}
        onClick={() => activeTab === 'formats' && handleFormatClick(item as Format)}
      >
        {activeTab === 'workers' && (
          <>
            <td className="px-6 py-4 font-mono font-bold text-blue-600">{(item as Worker).employee_code}</td>
            <td className="px-6 py-4 font-bold text-slate-800">{(item as Worker).full_name}</td>
            <td className="px-6 py-4 text-slate-600">{(item as Worker).job_title}</td>
            <td className="px-6 py-4 font-mono text-blue-600">{((item as Worker).hourly_cost ?? 0).toFixed(2)}€</td>
            <td className="px-6 py-4">
              <span className={cn(
                "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest",
                (item as Worker).is_active ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
              )}>
                {(item as Worker).is_active ? 'Activo' : 'Inactivo'}
              </span>
            </td>
          </>
        )}
        {activeTab === 'lines' && (
          <>
            <td className="px-6 py-4 font-mono font-bold text-blue-600">{(item as Line).code}</td>
            <td className="px-6 py-4 font-bold text-slate-800">{(item as Line).name}</td>
            <td className="px-6 py-4 text-slate-600">{(item as Line).process_type}</td>
            <td className="px-6 py-4 text-slate-600">{(item as Line).area}</td>
            <td className="px-6 py-4">
              <span className={cn(
                "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest",
                (item as Line).is_active ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
              )}>
                {(item as Line).is_active ? 'Activo' : 'Inactivo'}
              </span>
            </td>
          </>
        )}
        {activeTab === 'formats' && (
          <>
            <td className="px-6 py-4 font-mono font-bold text-blue-600">{(item as Format).code}</td>
            <td className="px-6 py-4 font-bold text-slate-800">{(item as Format).name}</td>
            <td className="px-6 py-4 text-slate-600">{(item as Format).family}</td>
            <td className="px-6 py-4 font-mono text-slate-600">{(item as Format).unit_weight}kg</td>
            <td className="px-6 py-4">
              <span className={cn(
                "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest",
                (item as Format).is_active ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
              )}>
                {(item as Format).is_active ? 'Activo' : 'Inactivo'}
              </span>
            </td>
          </>
        )}
        {activeTab === 'auxiliaries' && (
          <>
            <td className="px-6 py-4 font-mono font-bold text-blue-600">{(item as Auxiliary).code}</td>
            <td className="px-6 py-4 font-bold text-slate-800">{(item as Auxiliary).name}</td>
            <td className="px-6 py-4 text-slate-600">{(item as Auxiliary).unit_of_measure}</td>
            <td className="px-6 py-4 font-mono text-blue-600">{((item as Auxiliary).unit_cost ?? 0).toFixed(4)}€</td>
            <td className="px-6 py-4">
              <span className={cn(
                "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest",
                (item as Auxiliary).is_active ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
              )}>
                {(item as Auxiliary).is_active ? 'Activo' : 'Inactivo'}
              </span>
            </td>
          </>
        )}
        {activeTab === 'incident_causes' && (
          <>
            <td className="px-6 py-4">
              <span className={cn(
                "px-2 py-1 rounded text-[9px] font-black uppercase tracking-widest",
                (item as IncidentCause).incident_type === 'espera' ? "bg-amber-100 text-amber-700" : "bg-red-100 text-red-700"
              )}>
                {(item as IncidentCause).incident_type}
              </span>
            </td>
            <td className="px-6 py-4 font-bold text-slate-800">{(item as IncidentCause).category}</td>
            <td className="px-6 py-4 text-slate-600">{(item as IncidentCause).cause}</td>
            <td className="px-6 py-4">
              <span className={cn(
                "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest",
                (item as IncidentCause).is_active ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
              )}>
                {(item as IncidentCause).is_active ? 'Activo' : 'Inactivo'}
              </span>
            </td>
          </>
        )}
        <td className="px-6 py-4 text-right">
          <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
            {activeTab === 'formats' && (
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  handleFormatClick(item as Format);
                }}
                className="p-2 hover:bg-slate-100 text-slate-600 rounded-lg transition-colors"
                title="Ver Escandallo"
              >
                <FileText className="w-4 h-4" />
              </button>
            )}
            <button 
              onClick={(e) => {
                e.stopPropagation();
                setEditingItem(item);
                setIsModalOpen(true);
              }}
              className="p-2 hover:bg-blue-50 text-blue-600 rounded-lg transition-colors"
            >
              <Edit2 className="w-4 h-4" />
            </button>
            <button 
              onClick={(e) => {
                e.stopPropagation();
                handleDelete(item.id);
              }}
              disabled={isDeleting === item.id}
              className="p-2 hover:bg-red-50 text-red-600 rounded-lg transition-colors disabled:opacity-50"
            >
              {isDeleting === item.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
            </button>
          </div>
        </td>
      </tr>
    ));
  }

  function renderFormFields() {
    switch (activeTab) {
      case 'workers':
        return (
          <>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-black uppercase tracking-widest text-slate-500">Cód. Empleado</label>
                <input name="employee_code" defaultValue={editingItem?.employee_code} required className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-black uppercase tracking-widest text-slate-500">Nombre Completo</label>
                <input name="full_name" defaultValue={editingItem?.full_name} required className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-black uppercase tracking-widest text-slate-500">Puesto de Trabajo</label>
              <input name="job_title" defaultValue={editingItem?.job_title} required className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-black uppercase tracking-widest text-slate-500">Coste Hora (€)</label>
                <input name="hourly_cost" type="number" step="0.01" defaultValue={editingItem?.hourly_cost} required className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div className="flex items-end pb-3">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input name="is_active" type="checkbox" defaultChecked={editingItem ? editingItem.is_active : true} className="w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500" />
                  <span className="text-xs font-black uppercase tracking-widest text-slate-500">Activo</span>
                </label>
              </div>
            </div>
          </>
        );
      case 'lines':
        return (
          <>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-black uppercase tracking-widest text-slate-500">Código</label>
                <input name="code" defaultValue={editingItem?.code} required className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-black uppercase tracking-widest text-slate-500">Nombre</label>
                <input name="name" defaultValue={editingItem?.name} required className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-black uppercase tracking-widest text-slate-500">Tipo de Proceso</label>
              <input name="process_type" defaultValue={editingItem?.process_type} required className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-black uppercase tracking-widest text-slate-500">Área</label>
                <input name="area" defaultValue={editingItem?.area} required className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div className="flex items-end pb-3">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input name="is_active" type="checkbox" defaultChecked={editingItem ? editingItem.is_active : true} className="w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500" />
                  <span className="text-xs font-black uppercase tracking-widest text-slate-500">Activo</span>
                </label>
              </div>
            </div>
          </>
        );
      case 'formats':
        return (
          <>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-black uppercase tracking-widest text-slate-500">Código</label>
                <input name="code" defaultValue={editingItem?.code} required className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-black uppercase tracking-widest text-slate-500">Nombre</label>
                <input name="name" defaultValue={editingItem?.name} required className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-black uppercase tracking-widest text-slate-500">Familia</label>
              <input name="family" defaultValue={editingItem?.family} required className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-black uppercase tracking-widest text-slate-500">Peso Unitario (kg)</label>
                <input name="unit_weight" type="number" step="0.001" defaultValue={editingItem?.unit_weight} required className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div className="flex items-end pb-3">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input name="is_active" type="checkbox" defaultChecked={editingItem ? editingItem.is_active : true} className="w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500" />
                  <span className="text-xs font-black uppercase tracking-widest text-slate-500">Activo</span>
                </label>
              </div>
            </div>
          </>
        );
      case 'auxiliaries':
        return (
          <>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-black uppercase tracking-widest text-slate-500">Código</label>
                <input name="code" defaultValue={editingItem?.code} required className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-black uppercase tracking-widest text-slate-500">Nombre</label>
                <input name="name" defaultValue={editingItem?.name} required className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-black uppercase tracking-widest text-slate-500">Unidad de Medida</label>
              <input name="unit_of_measure" defaultValue={editingItem?.unit_of_measure} required className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-black uppercase tracking-widest text-slate-500">Coste Unitario (€)</label>
                <input name="unit_cost" type="number" step="0.0001" defaultValue={editingItem?.unit_cost} required className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div className="flex items-end pb-3">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input name="is_active" type="checkbox" defaultChecked={editingItem ? editingItem.is_active : true} className="w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500" />
                  <span className="text-xs font-black uppercase tracking-widest text-slate-500">Activo</span>
                </label>
              </div>
            </div>
          </>
        );
      case 'incident_causes':
        return (
          <>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-black uppercase tracking-widest text-slate-500">Tipo de Incidencia</label>
                <select name="incident_type" defaultValue={editingItem?.incident_type} required className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="espera">Espera</option>
                  <option value="averia">Avería</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-black uppercase tracking-widest text-slate-500">Categoría</label>
                <input name="category" defaultValue={editingItem?.category} required className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-black uppercase tracking-widest text-slate-500">Causa</label>
              <input name="cause" defaultValue={editingItem?.cause} required className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div className="flex items-end pb-3">
              <label className="flex items-center gap-3 cursor-pointer">
                <input name="is_active" type="checkbox" defaultChecked={editingItem ? editingItem.is_active : true} className="w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500" />
                <span className="text-xs font-black uppercase tracking-widest text-slate-500">Activo</span>
              </label>
            </div>
          </>
        );
    }
  }
}
