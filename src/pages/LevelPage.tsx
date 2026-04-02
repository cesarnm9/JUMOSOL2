import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Layout, Database, Activity, FileText, Users, Settings, AlertTriangle, LogOut } from 'lucide-react';
import Header from '@/src/components/Header';
import HelpModal from '@/src/components/HelpModal';
import ProductionDashboard from '@/src/pages/ProductionDashboard';
import Top5Dashboard from '@/src/pages/Top5Dashboard';
import Top15Dashboard from '@/src/pages/Top15Dashboard';
import Top60Dashboard from '@/src/pages/Top60Dashboard';
import { LevelConfig } from '@/src/types';

interface LevelPageProps {
  level: LevelConfig;
  onBack: () => void;
  onLogout: () => void;
  onShiftSelect?: (shiftId: string) => void;
  initialShiftId?: string | null;
}

export default function LevelPage({ level, onBack, onLogout, onShiftSelect, initialShiftId }: LevelPageProps) {
  const [isHelpOpen, setIsHelpOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Header level={level} onBack={onBack} onHelp={() => setIsHelpOpen(true)} />

      <main className="flex-grow p-6 md:p-12 max-w-7xl mx-auto w-full">
        {level.id === 'production' ? (
          <ProductionDashboard level={level} initialShiftId={initialShiftId} />
        ) : level.id === 'top5' ? (
          <Top5Dashboard level={level} onShiftSelect={onShiftSelect} />
        ) : level.id === 'top15' ? (
          <Top15Dashboard level={level} onShiftSelect={onShiftSelect} />
        ) : level.id === 'top60' ? (
          <Top60Dashboard level={level} onShiftSelect={onShiftSelect} />
        ) : (
          /* Placeholder Content for other levels */
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
          >
            {/* Welcome Banner */}
            <div className="bg-white rounded-3xl p-8 md:p-12 shadow-sm border border-slate-200 flex flex-col md:flex-row items-center gap-8">
              <div className={`w-24 h-24 rounded-3xl ${level.color} flex items-center justify-center text-white shadow-xl`}>
                <Layout className="w-12 h-12" />
              </div>
              <div className="text-center md:text-left flex-grow">
                <h2 className="text-3xl md:text-4xl font-black text-slate-800 uppercase tracking-tight mb-2">
                  Panel de {level.name}
                </h2>
                <p className="text-lg text-slate-500 font-medium max-w-2xl">
                  Esta sección está actualmente en fase de desarrollo. Aquí se mostrará toda la información relevante para el nivel de <span className="font-bold text-slate-700">{level.name}</span>.
                </p>
              </div>
              <button 
                onClick={onLogout}
                className="flex items-center gap-2 px-6 py-3 bg-slate-100 hover:bg-red-50 text-slate-600 hover:text-red-600 rounded-2xl transition-all font-bold uppercase tracking-widest border border-slate-200"
              >
                <LogOut className="w-5 h-5" />
                Salir
              </button>
            </div>

            {/* Grid of Placeholder Widgets */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {/* Widget 1: Status */}
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
                <div className="flex items-center justify-between mb-6">
                  <div className="p-3 bg-blue-50 rounded-xl text-blue-600">
                    <Activity className="w-6 h-6" />
                  </div>
                  <span className="px-3 py-1 bg-emerald-100 text-emerald-700 text-xs font-bold rounded-full uppercase tracking-wider">
                    Activo
                  </span>
                </div>
                <h3 className="text-lg font-bold text-slate-800 mb-2 uppercase tracking-wide">Estado del Módulo</h3>
                <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden mb-4">
                  <div className="h-full bg-blue-500 w-3/4" />
                </div>
                <p className="text-slate-500 text-sm">Preparado para integración de datos en tiempo real.</p>
              </div>

              {/* Widget 2: Data Source */}
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
                <div className="flex items-center justify-between mb-6">
                  <div className="p-3 bg-indigo-50 rounded-xl text-indigo-600">
                    <Database className="w-6 h-6" />
                  </div>
                  <span className="px-3 py-1 bg-amber-100 text-amber-700 text-xs font-bold rounded-full uppercase tracking-wider">
                    Pendiente
                  </span>
                </div>
                <h3 className="text-lg font-bold text-slate-800 mb-2 uppercase tracking-wide">Conexión Supabase</h3>
                <p className="text-slate-500 text-sm mb-4">Estructura de tablas definida. Esperando configuración de credenciales.</p>
                <div className="flex gap-2">
                  <div className="w-full h-8 bg-slate-50 rounded-lg animate-pulse" />
                  <div className="w-full h-8 bg-slate-50 rounded-lg animate-pulse" />
                </div>
              </div>

              {/* Widget 3: Future Features */}
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
                <div className="flex items-center justify-between mb-6">
                  <div className="p-3 bg-slate-50 rounded-xl text-slate-600">
                    <Settings className="w-6 h-6" />
                  </div>
                </div>
                <h3 className="text-lg font-bold text-slate-800 mb-2 uppercase tracking-wide">Próximas Funciones</h3>
                <ul className="space-y-3">
                  {[1, 2, 3].map(i => (
                    <li key={i} className="flex items-center gap-3">
                      <div className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                      <div className="h-4 bg-slate-50 rounded w-full animate-pulse" />
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Large Placeholder Section */}
            <div className="bg-slate-900 rounded-3xl p-12 text-center border border-slate-800 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-8 opacity-10">
                <AlertTriangle className="w-48 h-48 text-white" />
              </div>
              <div className="relative z-10">
                <h3 className="text-2xl font-bold text-white uppercase tracking-widest mb-4">Área de Visualización de Datos</h3>
                <p className="text-slate-400 max-w-xl mx-auto mb-8">
                  En esta zona se implementarán los gráficos, tablas y dashboards específicos para {level.name}.
                </p>
                <div className="flex flex-wrap justify-center gap-4">
                  <div className="px-6 py-3 bg-white/10 rounded-xl text-white/50 font-bold uppercase tracking-widest border border-white/10">
                    Gráficos D3.js
                  </div>
                  <div className="px-6 py-3 bg-white/10 rounded-xl text-white/50 font-bold uppercase tracking-widest border border-white/10">
                    Tablas React-Table
                  </div>
                  <div className="px-6 py-3 bg-white/10 rounded-xl text-white/50 font-bold uppercase tracking-widest border border-white/10">
                    Exportación PDF/Excel
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </main>

      <HelpModal
        isOpen={isHelpOpen}
        onClose={() => setIsHelpOpen(false)}
        screenCode={level.id}
      />
    </div>
  );
}
