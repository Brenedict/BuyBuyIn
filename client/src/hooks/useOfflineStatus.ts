import { useSyncExternalStore } from "react";
import OfflineStore from "../api/offlineStore";

export function useOfflineStatus() {
    return useSyncExternalStore(OfflineStore.subscribe, OfflineStore.getState);
}
