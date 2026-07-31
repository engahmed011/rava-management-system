export type NetworkStatusListener = (isOnline: boolean) => void;

export class ConnectivityMonitor {
  private static instance: ConnectivityMonitor | null = null;
  private listeners: Set<NetworkStatusListener> = new Set();
  private onlineStatus: boolean;

  private constructor() {
    this.onlineStatus = typeof navigator !== 'undefined' ? navigator.onLine : true;
    this.setupListeners();
  }

  public static getInstance(): ConnectivityMonitor {
    if (!ConnectivityMonitor.instance) {
      ConnectivityMonitor.instance = new ConnectivityMonitor();
    }
    return ConnectivityMonitor.instance;
  }

  private setupListeners(): void {
    if (typeof window === 'undefined') return;

    window.addEventListener('online', () => {
      this.onlineStatus = true;
      console.log('[ConnectivityMonitor] Status changed: ONLINE');
      this.notifyListeners(true);
    });

    window.addEventListener('offline', () => {
      this.onlineStatus = false;
      console.log('[ConnectivityMonitor] Status changed: OFFLINE');
      this.notifyListeners(false);
    });
  }

  public isOnline(): boolean {
    if (typeof navigator !== 'undefined') {
      return navigator.onLine;
    }
    return this.onlineStatus;
  }

  public subscribe(listener: NetworkStatusListener): () => void {
    this.listeners.add(listener);
    listener(this.isOnline());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notifyListeners(isOnline: boolean): void {
    this.listeners.forEach((listener) => {
      try {
        listener(isOnline);
      } catch (err) {
        console.warn('[ConnectivityMonitor] Listener error:', err);
      }
    });
  }
}
