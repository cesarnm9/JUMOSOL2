import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, HelpCircle, Info, Loader2 } from 'lucide-react';
import { ScreenHelp } from '@/src/types';
import { DataService } from '@/src/services/dataService';

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
  screenCode: string;
}

export default function HelpModal({ isOpen, onClose, screenCode }: HelpModalProps) {
  const [help, setHelp] = useState<ScreenHelp | null>(null);
  const [helpSource, setHelpSource] = useState<'supabase' | 'fallback'>('fallback');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const fetchHelp = async () => {
        setIsLoading(true);
        const result = await DataService.getScreenHelp(screenCode);
        setHelp(result.help);
        setHelpSource(result.source);
        setIsLoading(false);
      };
      fetchHelp();
    }
  }, [isOpen, screenCode]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div 
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden"
          >
            <div className="p-6 bg-slate-800 text-white flex justify-between items-center">
              <div className="flex items-center gap-3">
                <HelpCircle className="w-6 h-6 text-blue-400" />
                <div className="flex flex-col">
                  <h2 className="text-xl font-bold uppercase tracking-wider">Ayuda del Sistema</h2>
                  <span className={`text-[10px] font-bold uppercase tracking-widest ${helpSource === 'supabase' ? 'text-emerald-400' : 'text-amber-400'}`}>
                    Fuente: {helpSource === 'supabase' ? 'Supabase' : 'fallback local'}
                  </span>
                </div>
              </div>
              <button onClick={onClose} className="p-1 hover:bg-white/20 rounded-full transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-8 min-h-[300px] flex flex-col">
              {isLoading ? (
                <div className="flex-grow flex flex-col items-center justify-center text-slate-400">
                  <Loader2 className="w-10 h-10 animate-spin mb-4" />
                  <p className="font-bold uppercase tracking-widest text-xs">Consultando base de conocimientos...</p>
                </div>
              ) : help ? (
                <div className="space-y-8">
                  <section className="flex gap-4">
                    <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
                      <Info className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-slate-800 mb-1">{help.help_title}</h3>
                      <p className="text-slate-600 leading-relaxed">{help.help_body}</p>
                    </div>
                  </section>
                </div>
              ) : (
                <div className="flex-grow flex items-center justify-center text-slate-400 italic">
                  No se ha encontrado ayuda específica para esta sección.
                </div>
              )}
            </div>

            <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end">
              <button
                onClick={onClose}
                className="px-6 py-2 bg-slate-800 text-white font-bold rounded-lg hover:bg-slate-700 transition-colors"
              >
                Entendido
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
