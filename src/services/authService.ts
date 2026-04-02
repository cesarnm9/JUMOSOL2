import { AccessLevel, LevelConfig } from '../types';

export class AuthService {
  private static SESSION_KEY = 'jumosol_access_level';

  /**
   * Validates a PIN for a specific level.
   * ONLY validates against the requested level's PIN.
   */
  static async validatePin(
    pin: string, 
    requestedLevelId: AccessLevel, 
    levels: LevelConfig[]
  ): Promise<{ success: boolean; grantedLevel?: AccessLevel }> {
    
    console.log(`[DEBUG-AUTH] Intento de acceso:`);
    console.log(` - Nivel seleccionado: ${requestedLevelId}`);
    
    const requestedLevel = levels.find(l => l.id === requestedLevelId);

    if (!requestedLevel) {
      console.error(`[DEBUG-AUTH] ERROR: Nivel solicitado no encontrado: ${requestedLevelId}`);
      return { success: false };
    }

    // Check if it's the specific PIN for the requested level ONLY
    if (pin === requestedLevel.pin_code) {
      console.log(`[DEBUG-AUTH] ÉXITO: PIN correcto.`);
      console.log(` - Nivel concedido: ${requestedLevelId}`);
      this.saveSession(requestedLevelId);
      console.log(` - Nivel actual en sesión: ${this.getSession()}`);
      return { success: true, grantedLevel: requestedLevelId };
    }

    console.warn(`[DEBUG-AUTH] FALLO: PIN incorrecto para nivel ${requestedLevelId}`);
    return { success: false };
  }

  /**
   * Checks if the current session has access to a specific level based on inheritance rules.
   */
  static hasAccess(requestedLevelId: AccessLevel, levels: LevelConfig[]): boolean {
    const currentLevelId = this.getSession();
    
    // Debug log for access check
    // console.log(`[AUTH] Comprobando acceso: Sesión actual (${currentLevelId}) -> Nivel solicitado (${requestedLevelId})`);

    if (!currentLevelId) return false;

    // Master has total access
    if (currentLevelId === 'master') return true;

    // If it's the same level, obviously yes
    if (currentLevelId === requestedLevelId) return true;

    // Inheritance rules:
    // production (0)
    // top5 (1)
    // top15 (2)
    // top60 (3)
    // financial (4)
    // master (5)

    const hierarchy: Record<AccessLevel, number> = {
      'production': 0,
      'top5': 1,
      'top15': 2,
      'top60': 3,
      'financial': 4,
      'master': 5
    };

    const currentRank = hierarchy[currentLevelId];
    const requestedRank = hierarchy[requestedLevelId];

    // Financial is independent (only master or financial PIN can access it)
    if (requestedLevelId === 'financial') {
      return currentLevelId === 'financial';
    }

    // Financial level cannot access production levels (it's independent)
    if (currentLevelId === 'financial') {
      return false; // We already checked if requestedLevelId was 'financial' above
    }

    // For production levels (production, top5, top15, top60):
    // Higher rank means access to lower ranks in the same branch
    // top60 (3) -> top15 (2) -> top5 (1) -> production (0)
    if (currentRank >= 0 && currentRank <= 3 && requestedRank >= 0 && requestedRank <= 3) {
      return currentRank >= requestedRank;
    }

    return false;
  }

  private static saveSession(level: AccessLevel) {
    sessionStorage.setItem(this.SESSION_KEY, level);
    console.log(`[AUTH] Sesión guardada: ${level}`);
  }

  static getSession(): AccessLevel | null {
    const session = sessionStorage.getItem(this.SESSION_KEY) as AccessLevel | null;
    return session;
  }

  static clearSession() {
    sessionStorage.removeItem(this.SESSION_KEY);
    console.log('[AUTH] Sesión cerrada');
  }
}

/**
 * Supabase Readiness Note:
 * To migrate to Supabase, we would:
 * 1. Replace MOCK_PINS with a call to a Supabase function or table.
 * 2. Use supabase.auth.signInWithPassword or a custom RPC for PIN validation.
 * 3. Store the JWT/Session in Supabase Auth instead of sessionStorage.
 */
