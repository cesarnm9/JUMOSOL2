import React from 'react';
import * as Icons from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { LevelConfig } from '@/src/types';

interface IndustrialButtonProps {
  level: LevelConfig;
  onClick: () => void;
}

export default function IndustrialButton({ level, onClick }: IndustrialButtonProps) {
  // Dynamically get the icon component
  const IconComponent = (Icons as any)[level.icon];

  return (
    <button
      onClick={onClick}
      className={cn(
        "group relative w-full h-48 md:h-64 rounded-2xl p-8 flex flex-col items-center justify-center gap-4 transition-all duration-300 shadow-xl hover:shadow-2xl hover:-translate-y-2 overflow-hidden",
        level.color
      )}
    >
      {/* Background pattern */}
      <div className="absolute inset-0 opacity-10 pointer-events-none">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white via-transparent to-transparent" />
      </div>

      <div className="relative z-10 p-6 bg-white/20 rounded-3xl group-hover:scale-110 transition-transform duration-300">
        {IconComponent && <IconComponent className="w-12 h-12 md:w-16 md:h-16 text-white" />}
      </div>

      <div className="relative z-10 text-center">
        <h3 className="text-2xl md:text-3xl font-black text-white uppercase tracking-widest">
          {level.name}
        </h3>
        <p className="text-white/70 text-sm font-bold uppercase tracking-tighter mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
          Acceso Restringido
        </p>
      </div>

      {/* Industrial accent */}
      <div className="absolute bottom-0 right-0 w-16 h-16 bg-white/10 -rotate-45 translate-x-8 translate-y-8" />
    </button>
  );
}
