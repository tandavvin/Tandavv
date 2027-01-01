// src/features/admin-template-studio/state/selectionStore.js

import { useCallback, useState } from "react";

export function useStudioSelection(initialPageId = "home") {
    const [selectedPageId, setSelectedPageId] = useState(initialPageId);
    const [selectedNodeId, setSelectedNodeId] = useState(`page:${initialPageId}`);
    const [selectedNodeIds, setSelectedNodeIds] = useState([`page:${initialPageId}`]);
    const [hoveredNodeId, setHoveredNodeId] = useState(null);
    const [leftMode, setLeftMode] = useState("navigator"); // "pages" | "navigator" | "library" | "add"
    const [activeAddTab, setActiveAddTab] = useState("elements"); // "elements" | "containers" | "sections"
    const [activePropertyTab, setActivePropertyTab] = useState("content");

    const selectNode = useCallback((nodeId, { shiftKey = false } = {}) => {
        if (!nodeId) return;
        if (shiftKey && nodeId !== "website" && !nodeId.startsWith("page:")) {
            setSelectedNodeIds((prev) => {
                const exists = prev.includes(nodeId);
                const next = exists
                    ? prev.filter((id) => id !== nodeId)
                    : [...prev.filter((id) => id !== "website" && !id.startsWith("page:")), nodeId];
                return next.length > 0 ? next : [nodeId];
            });
            setSelectedNodeId(nodeId);
        } else {
            setSelectedNodeId(nodeId);
            setSelectedNodeIds([nodeId]);
        }
        if (nodeId.startsWith("page:") || nodeId.startsWith("section:") || nodeId.startsWith("element:")) {
            const parts = nodeId.split(":");
            if (parts[1]) setSelectedPageId(parts[1]);
        }
    }, []);

    const selectManyNodes = useCallback((nodeIds = []) => {
        const clean = Array.from(new Set(nodeIds)).filter(Boolean);
        if (clean.length === 0) return;
        setSelectedNodeIds(clean);
        setSelectedNodeId(clean[0]);
    }, []);

    const clearMultiSelection = useCallback(() => {
        setSelectedNodeIds((prev) => (prev.length > 0 ? [prev[0]] : []));
    }, []);

    const openAddPanel = useCallback((tab = "elements") => {
        setActiveAddTab(tab);
        setLeftMode("add");
    }, []);

    const closeAddPanel = useCallback(() => {
        setLeftMode("navigator");
    }, []);

    return {
        selectedPageId,
        setSelectedPageId,
        selectedNodeId,
        setSelectedNodeId,
        selectedNodeIds,
        setSelectedNodeIds,
        hoveredNodeId,
        setHoveredNodeId,
        leftMode,
        setLeftMode,
        activeAddTab,
        setActiveAddTab,
        activePropertyTab,
        setActivePropertyTab,
        selectNode,
        selectManyNodes,
        clearMultiSelection,
        openAddPanel,
        closeAddPanel,
    };
}
