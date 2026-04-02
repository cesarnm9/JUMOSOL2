import React, { useState, useEffect } from 'react';
import Home from '@/src/pages/Home';
import LevelPage from '@/src/pages/LevelPage';
import AdminDashboard from '@/src/pages/AdminDashboard';
import PinModal from '@/src/components/PinModal';
import { LevelConfig, AccessLevel, AppSettings } from '@/src/types';
import { AuthService } from '@/src/services/authService';
import { DataService } from '@/src/services/dataService';
import { Loader2, AlertCircle } from 'lucide-react';

export default function App() {
  const [currentLevel, setCurrentLevel] = useState<LevelConfig | null>(null);
  const [selectedLevelForPin, setSelectedLevelForPin] = useState<LevelConfig | null>(null);
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [sessionLevel, setSessionLevel] = useState<AccessLevel | null>(null);
  const [selectedShiftId, setSelectedShiftId] = useState<string | null>(null);
  
  // Supabase Data
  const [levels, setLevels] = useState<LevelConfig[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [dataSource, setDataSource] = useState<'supabase' | 'fallback'>('fallback');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const initApp = async () => {
      try {
        setIsLoading(true);
        const [settingsResult, fetchedLevels] = await Promise.all([
          DataService.getAppSettings(),
          DataService.getAccessLevels()
        ]);
        
        setSettings(settingsResult.settings);
        setDataSource(settingsResult.source);
        setLevels(fetchedLevels);
        
        // Initialize session from storage
        setSessionLevel(AuthService.getSession());
      } catch (err) {
        setError('Error al conectar con el servidor. Por favor, compruebe su conexión.');
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };

    initApp();
  }, []);

  const handleLevelSelect = (level: LevelConfig) => {
    // Check if user already has access to this level through session hierarchy
    if (AuthService.hasAccess(level.id, levels)) {
      setCurrentLevel(level);
    } else {
      // If no access, open PIN modal
      setSelectedLevelForPin(level);
      setIsPinModalOpen(true);
    }
  };

  const handlePinSuccess = (grantedLevel: AccessLevel) => {
    setSessionLevel(grantedLevel);
    if (selectedLevelForPin) {
      setCurrentLevel(selectedLevelForPin);
      setIsPinModalOpen(false);
      setSelectedLevelForPin(null);
    }
  };

  const handleBackToHome = () => {
    setCurrentLevel(null);
    setSelectedShiftId(null);
  };

  const handleLogout = () => {
    AuthService.clearSession();
    setSessionLevel(null);
    setCurrentLevel(null);
    setSelectedShiftId(null);
  };

  const handleShiftSelect = (shiftId: string) => {
    const productionLevel = levels.find(l => l.id === 'production');
    if (productionLevel) {
      setSelectedShiftId(shiftId);
      setCurrentLevel(productionLevel);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center text-white p-6">
        <Loader2 className="w-12 h-12 text-blue-500 animate-spin mb-4" />
        <p className="text-xl font-bold uppercase tracking-widest animate-pulse">Cargando Jumosol App...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center text-white p-6 text-center">
        <AlertCircle className="w-16 h-16 text-red-500 mb-6" />
        <h1 className="text-3xl font-black uppercase tracking-tighter mb-4">Error de Conexión</h1>
        <p className="text-slate-400 max-w-md mb-8">{error}</p>
        <button 
          onClick={() => window.location.reload()}
          className="px-8 py-3 bg-blue-600 hover:bg-blue-700 rounded-xl font-bold uppercase tracking-widest transition-colors"
        >
          Reintentar
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 font-sans selection:bg-blue-200 selection:text-blue-900">
      {currentLevel ? (
        currentLevel.id === 'master' ? (
          <AdminDashboard
            level={currentLevel}
            onBack={handleBackToHome}
            onLogout={handleLogout}
          />
        ) : (
          <LevelPage 
            level={currentLevel} 
            onBack={handleBackToHome} 
            onLogout={handleLogout}
            onShiftSelect={handleShiftSelect}
            initialShiftId={selectedShiftId}
          />
        )
      ) : (
        <Home 
          onLevelSelect={handleLevelSelect} 
          sessionLevel={sessionLevel}
          onLogout={handleLogout}
          levels={levels}
          settings={settings}
          dataSource={dataSource}
        />
      )}

      {selectedLevelForPin && (
        <PinModal
          isOpen={isPinModalOpen}
          onClose={() => setIsPinModalOpen(false)}
          onSuccess={handlePinSuccess}
          level={selectedLevelForPin}
          levels={levels}
        />
      )}
    </div>
  );
}
