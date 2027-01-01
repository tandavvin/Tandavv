// src/features/admin-template-studio/state/selectionStore.js

import { useCallback, useState } from "react";

export function useStudioSelection(initialPageId = "home") {
    const [selectedPageId, setSelectedPageId] = useState(initialPageId);
    const [selectedNodeId, setSelectedNodeId] = useState(`page:${initialPageId}`);
    const [hoveredNodeId, setHoveredNodeId] = useState(null);
    const [leftMode, setLeftMode] = useState("navigator"); // "navigator" | "add"
    const [activeAddTab, setActiveAddTab] = useState("elements"); // "elements" | "containers" | "sections"
    const [activePropertyTab, setActivePropertyTab] = useState("content");

    const selectNode = useCallback((nodeId) => {
        if (!nodeId) return;
        setSelectedNodeId(nodeId);
        if (nodeId.startsWith("page:") || nodeId.startsWith("section:") || nodeId.startsWith("element:")) {
            const parts = nodeId.split(":");
            if (parts[1]) setSelectedPageId(parts[1]);
        }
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
        hoveredNodeId,
        setHoveredNodeId,
        leftMode,
        setLeftMode,
        activeAddTab,
        setActiveAddTab,
        activePropertyTab,
        setActivePropertyTab,
        selectNode,
        openAddPanel,
        closeAddPanel,
    };
}
