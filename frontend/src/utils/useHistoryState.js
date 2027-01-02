// src/utils/useHistoryState.js
//
// useState + undo / redo. Rapid changes (like typing a sentence) are grouped into ONE history entry,
// so Undo steps back by "an edit", not by a single keystroke.

import { useCallback, useRef, useState } from "react";

export function useHistoryState(initial, { limit = 100, burstMs = 600 } = {}) {
    const [state, setState] = useState(initial);
    const [counts, setCounts] = useState({ undo: 0, redo: 0 });

    const live = useRef(initial);
    const past = useRef([]);
    const future = useRef([]);
    const burst = useRef(false);
    const timer = useRef(null);
    const txBase = useRef(null);

    const sync = useCallback(() => setCounts({ undo: past.current.length, redo: future.current.length }), []);

    const set = useCallback(
        (updater) => {
            const prev = live.current;
            const next = typeof updater === "function" ? updater(prev) : updater;
            if (next === prev) return;

            txBase.current = null;
            if (!burst.current) {
                past.current.push(prev);
                if (past.current.length > limit) past.current.shift();
                future.current = [];
                burst.current = true;
            }
            clearTimeout(timer.current);
            timer.current = setTimeout(() => {
                burst.current = false;
            }, burstMs);

            live.current = next;
            setState(next);
            sync();
        },
        [limit, burstMs, sync]
    );

    const beginTransaction = useCallback(() => {
        clearTimeout(timer.current);
        burst.current = false;
        if (txBase.current === null) {
            txBase.current = live.current;
        }
    }, []);

    const preview = useCallback((updater) => {
        if (txBase.current === null) {
            txBase.current = live.current;
        }
        clearTimeout(timer.current);
        burst.current = false;
        const prev = live.current;
        const next = typeof updater === "function" ? updater(prev) : updater;
        if (next === prev) return;
        live.current = next;
        setState(next);
    }, []);

    const commitTransaction = useCallback(() => {
        const base = txBase.current;
        txBase.current = null;
        if (base === null || base === live.current) return;
        past.current.push(base);
        if (past.current.length > limit) past.current.shift();
        future.current = [];
        sync();
    }, [limit, sync]);

    const cancelTransaction = useCallback(() => {
        const base = txBase.current;
        txBase.current = null;
        if (base === null) return;
        if (live.current !== base) {
            live.current = base;
            setState(base);
        }
    }, []);

    const undo = useCallback(() => {
        if (past.current.length === 0) return;
        clearTimeout(timer.current);
        burst.current = false;
        txBase.current = null;
        future.current.push(live.current);
        const prev = past.current.pop();
        live.current = prev;
        setState(prev);
        sync();
    }, [sync]);

    const redo = useCallback(() => {
        if (future.current.length === 0) return;
        clearTimeout(timer.current);
        burst.current = false;
        txBase.current = null;
        past.current.push(live.current);
        const next = future.current.pop();
        live.current = next;
        setState(next);
        sync();
    }, [sync]);

    // replace the state AND forget the history (used when a store is loaded)
    const reset = useCallback(
        (next) => {
            clearTimeout(timer.current);
            burst.current = false;
            txBase.current = null;
            past.current = [];
            future.current = [];
            live.current = next;
            setState(next);
            sync();
        },
        [sync]
    );

    return {
        state,
        set,
        beginTransaction,
        preview,
        commitTransaction,
        cancelTransaction,
        undo,
        redo,
        reset,
        canUndo: counts.undo > 0,
        canRedo: counts.redo > 0,
    };
}
