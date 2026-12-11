export type OfflineState = {
    isOffline: boolean;
    lastCheckedAt: number | null;
    lastSyncedAt: string | null;
    pendingCount: number;
    snapshotAt: string | null;
};

const createInitialState = (): OfflineState => ({
    isOffline: typeof navigator !== "undefined" ? !navigator.onLine : false,
    lastCheckedAt: null,
    lastSyncedAt: null,
    pendingCount: 0,
    snapshotAt: null,
});

class OfflineStore {
    private state: OfflineState = createInitialState();
    private listeners = new Set<() => void>();

    public subscribe = (listener: () => void) => {
        this.listeners.add(listener);

        return () => {
            this.listeners.delete(listener);
        };
    };

    private notify = () => {
        this.listeners.forEach((listener) => listener());
    };

    private setState = (partial: Partial<OfflineState>) => {
        this.state = { ...this.state, ...partial };
        this.notify();
    };

    public getState = (): OfflineState => {
        return this.state;
    };

    public setOffline = (isOffline: boolean) => {
        if (this.state.isOffline === isOffline) return;
        this.setState({ isOffline, lastCheckedAt: Date.now() });
    };

    public markSynced = (nowISO?: string) => {
        this.setState({ lastSyncedAt: nowISO ?? new Date().toISOString(), pendingCount: 0 });
    };

    public setPendingCount = (n: number) => {
        const pendingCount = Math.max(0, Math.floor(n));
        if (this.state.pendingCount === pendingCount) return;
        this.setState({ pendingCount });
    };

    public setSnapshotAt = (iso: string | null) => {
        if (this.state.snapshotAt === iso) return;
        this.setState({ snapshotAt: iso });
    };

    public reset = () => {
        this.state = createInitialState();
        this.notify();
    };
}

export default new OfflineStore();
