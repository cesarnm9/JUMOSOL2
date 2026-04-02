import React from 'react';
import { ChevronLeft, HelpCircle } from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { LevelConfig } from '@/src/types';

interface HeaderProps {
  level: LevelConfig;
  onBack: () => void;
  onHelp: () => void;
}

export default function Header({ level, onBack, onHelp }: HeaderProps) {
  return (
    <header className={cn("sticky top-0 z-40 w-full h-16 text-white shadow-lg flex items-center justify-between px-4 md:px-8", level.color)}>
      <div className="flex items-center gap-4">
        <button
          onClick={onBack}
          className="p-2 hover:bg-white/20 rounded-full transition-colors flex items-center justify-center"
          aria-label="Volver"
        >
          <ChevronLeft className="w-8 h-8" />
        </button>
        <h1 className="text-xl md:text-2xl font-bold uppercase tracking-widest truncate max-w-[200px] md:max-w-none">
          {level.name}
        </h1>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={onHelp}
          className="flex items-center gap-2 px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg transition-colors font-bold text-sm md:text-base uppercase tracking-wider"
        >
          <HelpCircle className="w-5 h-5" />
          <span className="hidden sm:inline">Ayuda</span>
        </button>
      </div>
    </header>
  );
}
