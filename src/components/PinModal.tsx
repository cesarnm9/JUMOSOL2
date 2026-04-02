import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Lock, CheckCircle2, AlertCircle } from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { LevelConfig, AccessLevel } from '@/src/types';
import { AuthService } from '@/src/services/authService';

interface PinModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (grantedLevel: AccessLevel) => void;
  level: LevelConfig;
  levels: LevelConfig[];
}

export default function PinModal({ isOpen, onClose, onSuccess, level, levels }: PinModalProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const [success, setSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setPin('');
      setError(false);
      setSuccess(false);
      setIsSubmitting(false);
    }
  }, [isOpen]);

  const handlePinSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (pin.length < 4 || isSubmitting) return;

    setIsSubmitting(true);
    const result = await AuthService.validatePin(pin, level.id, levels);

    if (result.success && result.grantedLevel) {
      setSuccess(true);
      setError(false);
      setTimeout(() => {
        onSuccess(result.grantedLevel!);
      }, 1000);
    } else {
      setError(true);
      setPin('');
      setIsSubmitting(false);
      setTimeout(() => setError(false), 2000);
    }
  };

  const addDigit = (digit: string) => {
    if (pin.length < 4 && !success) {
      const newPin = pin + digit;
      setPin(newPin);
      if (newPin.length === 4) {
        // Auto-submit when 4 digits are reached
        setTimeout(() => handlePinSubmit(), 100);
      }
    }
  };

  const removeDigit = () => {
    if (!success) {
      setPin(prev => prev.slice(0, -1));
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div 
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden"
          >
            <div className={cn("p-6 text-white flex justify-between items-center", level.color)}>
              <div className="flex items-center gap-3">
                <Lock className="w-6 h-6" />
                <h2 className="text-xl font-bold uppercase tracking-wider">Acceso Requerido</h2>
              </div>
              <button onClick={onClose} className="p-1 hover:bg-white/20 rounded-full transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-8">
              <div className="text-center mb-8">
                <h3 className="text-lg font-bold text-slate-800 uppercase tracking-wide mb-1">
                  Nivel: {level.name}
                </h3>
                <p className="text-slate-500 text-sm">Introduzca su PIN de acceso para continuar</p>
              </div>

              <div className="flex justify-center gap-4 mb-8">
                {[...Array(4)].map((_, i) => (
                  <div
                    key={i}
                    className={cn(
                      "w-4 h-4 rounded-full border-2 transition-all duration-200",
                      pin.length > i ? "bg-slate-800 border-slate-800 scale-110" : "border-slate-300"
                    )}
                  />
                ))}
              </div>

              <AnimatePresence mode="wait">
                {error && (
                  <motion.div
                    key="error"
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="flex items-center justify-center gap-2 text-red-600 mb-6 font-medium"
                  >
                    <AlertCircle className="w-5 h-5" />
                    <span>PIN Incorrecto. Inténtelo de nuevo.</span>
                  </motion.div>
                )}

                {success && (
                  <motion.div
                    key="success"
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="flex items-center justify-center gap-2 text-emerald-600 mb-6 font-medium"
                  >
                    <CheckCircle2 className="w-5 h-5" />
                    <span>Acceso Concedido</span>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="grid grid-cols-3 gap-4">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
                  <button
                    key={num}
                    onClick={() => addDigit(num.toString())}
                    disabled={success || isSubmitting}
                    className="h-16 text-2xl font-bold bg-slate-50 hover:bg-slate-100 active:bg-slate-200 rounded-xl transition-colors text-slate-800 disabled:opacity-50"
                  >
                    {num}
                  </button>
                ))}
                <div />
                <button
                  onClick={() => addDigit('0')}
                  disabled={success || isSubmitting}
                  className="h-16 text-2xl font-bold bg-slate-50 hover:bg-slate-100 active:bg-slate-200 rounded-xl transition-colors text-slate-800 disabled:opacity-50"
                >
                  0
                </button>
                <button
                  onClick={removeDigit}
                  disabled={success || isSubmitting}
                  className="h-16 flex items-center justify-center bg-slate-50 hover:bg-slate-100 active:bg-slate-200 rounded-xl transition-colors text-slate-800 disabled:opacity-50"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="mt-8">
                <button
                  onClick={() => handlePinSubmit()}
                  disabled={pin.length < 4 || success || isSubmitting}
                  className={cn(
                    "w-full py-4 rounded-xl text-white font-bold text-lg uppercase tracking-widest transition-all",
                    pin.length === 4 && !success && !isSubmitting ? level.color : "bg-slate-300 cursor-not-allowed"
                  )}
                >
                  {isSubmitting ? "Validando..." : "Validar PIN"}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
