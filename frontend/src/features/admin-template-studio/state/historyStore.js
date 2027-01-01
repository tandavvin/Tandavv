// src/features/admin-template-studio/state/historyStore.js

import { useHistoryState } from "../../../utils/useHistoryState";

export function useStudioHistory(initialState) {
    return useHistoryState(initialState);
}
