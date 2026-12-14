import { websocketService } from "./websocketService";
import type { SlideStats } from "../types/session";

interface SyncQueueItem {
  slideId: string;
  timestamp: number;
  retryCount: number;
}

class SessionSyncService {
  private static instance: SessionSyncService;
  private syncInterval: ReturnType<typeof setInterval> | null = null;
  private statsHeartbeatInterval: ReturnType<typeof setInterval> | null = null;
  private syncQueue: Map<string, SyncQueueItem> = new Map();
  private isSyncing = false;
  private currentSessionId: string | null = null;
  private onStatsUpdateCallback: ((slideId: string, stats: SlideStats) => void) | null = null;
  private onFullSyncCallback: ((data: any) => void) | null = null;

  private constructor() {
    this.setupListeners();
  }

  static getInstance(): SessionSyncService {
    if (!SessionSyncService.instance) {
      SessionSyncService.instance = new SessionSyncService();
    }
    return SessionSyncService.instance;
  }

  private setupListeners() {
    websocketService.on("full_slide_stats_response", (data: any) => {
      if (this.onStatsUpdateCallback && data.stats) {
        this.onStatsUpdateCallback(data.slideId, data.stats);
      }
      if (this.syncQueue.has(data.slideId)) {
        this.syncQueue.delete(data.slideId);
      }
    });

    websocketService.on("full_session_sync_response", (data: any) => {
      
      if (this.onFullSyncCallback) {
        this.onFullSyncCallback(data);
      }
      
      this.isSyncing = false;
    });

    websocketService.on("stats_heartbeat_response", (data: any) => {
      if (data.needsUpdate && data.stats && this.onStatsUpdateCallback) {
        this.onStatsUpdateCallback(data.slideId, data.stats);
      }
    });
  }

  startSessionSync(
    sessionId: string, 
    onStatsUpdate: (slideId: string, stats: SlideStats) => void, 
    onFullSync?: (data: any) => void
  ) {
    this.currentSessionId = sessionId;
    this.onStatsUpdateCallback = onStatsUpdate;
    this.onFullSyncCallback = onFullSync || null;
    
    this.stopSessionSync();
    
    // Executar sincronização completa imediatamente
    setTimeout(() => {
      this.requestFullSync();
    }, 500);
    
    // Configurar sincronização periódica (a cada 30 segundos)
    this.syncInterval = setInterval(() => {
      this.requestFullSync();
    }, 30000);    
  }

  stopSessionSync() {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }
    if (this.statsHeartbeatInterval) {
      clearInterval(this.statsHeartbeatInterval);
      this.statsHeartbeatInterval = null;
    }
    this.currentSessionId = null;
    this.syncQueue.clear();
    this.isSyncing = false;
    this.onStatsUpdateCallback = null;
    this.onFullSyncCallback = null;
  }

  requestFullSync() {
    if (!this.currentSessionId || !websocketService.isConnected() || this.isSyncing) {
      return;
    }
    
    this.isSyncing = true;
    websocketService.emit("request_full_session_sync", {
      sessionId: this.currentSessionId,
    });
    
    // Timeout para evitar ficar preso em syncing
    setTimeout(() => {
      if (this.isSyncing) {
        this.isSyncing = false;
      }
    }, 10000);
  }

  requestSlideStats(slideId: string, force = false) {
    if (!this.currentSessionId || !websocketService.isConnected()) {
      return;
    }
    
    if (!force && this.syncQueue.has(slideId)) {
      const item = this.syncQueue.get(slideId)!;
      if (Date.now() - item.timestamp < 5000) {
        return;
      }
    }
    
    this.syncQueue.set(slideId, {
      slideId,
      timestamp: Date.now(),
      retryCount: 0,
    });
    
    websocketService.emit("request_full_slide_stats", {
      sessionId: this.currentSessionId,
      slideId: slideId,
    });
  }

  updateCurrentSlide(slideId: string) {
    if (!this.currentSessionId || !websocketService.isConnected()) {
      return;
    }
    
    setTimeout(() => {
      this.requestSlideStats(slideId, true);
    }, 500);
  }

  updateSessionId(sessionId: string) {
    if (this.currentSessionId !== sessionId) {
      this.currentSessionId = sessionId;
      this.requestFullSync();
    }
  }

  isSyncServiceActive(): boolean {
    return this.syncInterval !== null;
  }
}

export const sessionSyncService = SessionSyncService.getInstance();