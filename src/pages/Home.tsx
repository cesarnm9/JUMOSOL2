import React from 'react';
import { motion } from 'motion/react';
import { Factory, ShieldCheck, HelpCircle, LogOut, User } from 'lucide-react';
import IndustrialButton from '@/src/components/IndustrialButton';
import { LevelConfig, AccessLevel, AppSettings } from '@/src/types';
import { AuthService } from '@/src/services/authService';

interface HomeProps {
  onLevelSelect: (level: LevelConfig) => void;
  sessionLevel: AccessLevel | null;
  onLogout: () => void;
  levels: LevelConfig[];
  settings: AppSettings | null;
  dataSource: 'supabase' | 'fallback';
}

export default function Home({ onLevelSelect, sessionLevel, onLogout, levels, settings, dataSource }: HomeProps) {
  const currentLevelConfig = levels.find(l => l.id === sessionLevel);
  const appName = settings?.app_name || 'Jumosol Production App';
  const companyName = settings?.company_name || 'Jumosol';

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      {/* Hero Section */}
      <header className="relative bg-slate-900 text-white py-16 px-6 md:py-24 md:px-12 overflow-hidden">
        {/* Background Industrial Pattern */}
        <div className="absolute inset-0 opacity-10 pointer-events-none">
          <div className="absolute top-0 left-0 w-full h-full bg-[linear-gradient(45deg,_#fff_25%,_transparent_25%,_transparent_50%,_#fff_50%,_#fff_75%,_transparent_75%,_transparent)] bg-[length:40px_40px]" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-12">
          <div className="text-center md:text-left">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex items-center justify-center md:justify-start gap-4 mb-6"
            >
              <div className="p-3 bg-blue-600 rounded-2xl shadow-lg shadow-blue-500/20">
                <Factory className="w-10 h-10 text-white" />
              </div>
              <div className="flex flex-col">
                <span className="px-4 py-1.5 bg-white/10 rounded-full text-sm font-bold uppercase tracking-widest border border-white/20">
                  V1.2 Supabase Connected
                </span>
                <span className={`mt-2 text-[10px] font-bold uppercase tracking-[0.2em] px-4 ${dataSource === 'supabase' ? 'text-emerald-400' : 'text-amber-400'}`}>
                  Fuente configuración: {dataSource === 'supabase' ? 'Supabase' : 'fallback local'}
                </span>
              </div>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-5xl md:text-7xl font-black uppercase tracking-tighter mb-4 leading-none"
            >
              {appName.split(' ')[0]} <span className="text-blue-500">{appName.split(' ').slice(1).join(' ')}</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-xl md:text-2xl text-slate-400 font-medium max-w-2xl leading-relaxed"
            >
              Control de producción, trazabilidad, indicadores y costes.
            </motion.p>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 }}
            className="flex flex-col items-center gap-4 p-8 bg-white/5 rounded-3xl border border-white/10 backdrop-blur-md min-w-[280px]"
          >
            {sessionLevel ? (
              <>
                <div className="p-4 bg-emerald-500/20 rounded-2xl border border-emerald-500/30">
                  <User className="w-10 h-10 text-emerald-400" />
                </div>
                <div className="text-center">
                  <p className="text-xs font-bold uppercase tracking-widest text-emerald-400 mb-1">Sesión Activa</p>
                  <p className="text-xl font-black text-white uppercase">{currentLevelConfig?.name}</p>
                  <button 
                    onClick={onLogout}
                    className="mt-4 flex items-center justify-center gap-2 w-full py-2 bg-white/10 hover:bg-red-500/20 hover:text-red-400 rounded-xl transition-all text-sm font-bold uppercase tracking-widest border border-white/10"
                  >
                    <LogOut className="w-4 h-4" />
                    Cerrar Sesión
                  </button>
                </div>
              </>
            ) : (
              <>
                <ShieldCheck className="w-16 h-16 text-blue-400" />
                <div className="text-center">
                  <p className="text-lg font-bold uppercase tracking-widest text-white">Entorno Seguro</p>
                  <p className="text-slate-400 text-sm">Acceso restringido por niveles</p>
                </div>
              </>
            )}
          </motion.div>
        </div>
      </header>

      {/* Main Grid */}
      <main className="flex-grow max-w-7xl mx-auto w-full px-6 py-12 md:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 md:gap-12">
          {levels.map((level, index) => {
            const hasAccess = AuthService.hasAccess(level.id, levels);
            return (
              <motion.div
                key={level.id}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 * index }}
                className="relative"
              >
                <IndustrialButton level={level} onClick={() => onLevelSelect(level)} />
                {hasAccess && (
                  <div className="absolute top-4 right-4 z-20 bg-emerald-500 text-white p-1.5 rounded-full shadow-lg border-2 border-white">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      </main>

      {/* Footer / Status Bar */}
      <footer className="bg-white border-t border-slate-200 py-6 px-8 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-emerald-500 rounded-full animate-pulse" />
            <span className="text-slate-600 text-sm font-bold uppercase tracking-wider">Sistema Online</span>
          </div>
          <div className="h-4 w-px bg-slate-200 hidden md:block" />
          <div className="text-slate-400 text-sm font-medium">© 2026 {companyName} Industrial Solutions</div>
        </div>

        <div className="flex items-center gap-4">
          <button className="flex items-center gap-2 text-slate-500 hover:text-blue-600 transition-colors text-sm font-bold uppercase tracking-wider">
            <HelpCircle className="w-5 h-5" />
            Soporte Técnico
          </button>
        </div>
      </footer>
    </div>
  );
}
