// src/features/admin-template-studio/properties/PropertiesPanel.jsx

import { useMemo } from "react";
import { Trash2 } from "lucide-react";
import {
    getPropertySchemaForNode,
    PROPERTY_TABS,
    TABS_BY_NODE_TYPE,
} from "../registry/propertyRegistry";
import { getPageById, getSectionData } from "../utils/treeUtils";
import { ensureNavbarChildren } from "../utils/layoutEngine";
import ContentProperties from "./ContentProperties";
import StyleProperties from "./StyleProperties";
import LayoutProperties from "./LayoutProperties";
import ResponsiveProperties from "./ResponsiveProperties";
import DataProperties from "./DataProperties";
import ActionProperties from "./ActionProperties";
import AdvancedProperties from "./AdvancedProperties";

export default function PropertiesPanel({
    selectedNodeId,
    studioConfig,
    templateMeta,
    setTemplateMeta,
    viewport = "desktop",
    onChangeViewport,
    activeTab,
    setActiveTab,
    onUpdateNode,
    onUpdateTheme,
    onDeleteNode,
}) {
    const nodeInfo = useMemo(() => {
        if (!selectedNodeId || selectedNodeId === "website") {
            return {
                nodeId: "website",
                nodeType: "website",
                label: templateMeta?.name || "My Website",
                data: studioConfig,
            };
        }
        const parts = selectedNodeId.split(":");
        const kind = parts[0];
        if (kind === "page") {
            const page = getPageById(studioConfig, parts[1]);
            return {
                nodeId: selectedNodeId,
                nodeType: "page",
                pageId: page?.id,
                label: page?.name || "Page",
                data: page,
            };
        }
        if (kind === "section") {
            const [, pageId, sectionId] = parts;
            const secData = getSectionData(studioConfig, pageId, sectionId);
            return {
                nodeId: selectedNodeId,
                nodeType: secData?.type === "container" ? "container" : "section",
                pageId,
                sectionId,
                label: secData?.heading || sectionId,
                data: secData,
            };
        }
        if (kind === "element") {
            const [, pageId, sectionId, elementId, nestedId] = parts;
            if (sectionId === "navbar") {
                const navChildren = ensureNavbarChildren(studioConfig?.navbar || {});
                const targetEl = nestedId
                    ? ((navChildren.find((c) => c.id === elementId)?.children || []).find((l) => l.id === nestedId) || null)
                    : (navChildren.find((c) => c.id === elementId) || null);
                return {
                    nodeId: selectedNodeId,
                    nodeType: "element",
                    pageId,
                    sectionId,
                    elementId: nestedId || elementId,
                    label: targetEl?.label || targetEl?.data?.text || "Navbar Item",
                    data: targetEl,
                };
            }
            const page = getPageById(studioConfig, pageId);
            const secCfg = page?.custom?.[sectionId];
            const el =
                secCfg?.type === "container"
                    ? (secCfg.elements || []).find((e) => e.id === elementId)
                    : secCfg?.element || secCfg;
            return {
                nodeId: selectedNodeId,
                nodeType: "element",
                pageId,
                sectionId,
                elementId,
                label: el?.label || el?.kind || "Element",
                data: el,
            };
        }
        return null;
    }, [selectedNodeId, studioConfig, templateMeta?.name]);

    const schema = useMemo(() => getPropertySchemaForNode(nodeInfo), [nodeInfo]);

    const availableTabs = useMemo(() => {
        const allowed = TABS_BY_NODE_TYPE[nodeInfo?.nodeType || "website"] || ["content"];
        return PROPERTY_TABS.filter((t) => allowed.includes(t.id));
    }, [nodeInfo?.nodeType]);

    const resolvedTab = availableTabs.some((t) => t.id === activeTab)
        ? activeTab
        : availableTabs[0]?.id || "content";

    const canDelete =
        nodeInfo &&
        nodeInfo.nodeType !== "website" &&
        !(nodeInfo.nodeType === "page" && nodeInfo.data?.isHomePage) &&
        !(nodeInfo.nodeType === "section" && nodeInfo.sectionId === "navbar");

    const handleUpdate = (patchFn) => {
        onUpdateNode?.(selectedNodeId || "website", patchFn);
    };

    return (
        <div className="flex h-full min-h-0 flex-col">
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-3.5 py-2.5">
                <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        {nodeInfo?.nodeType || "Node"} Properties
                    </p>
                    <p className="truncate text-xs font-bold text-slate-900">
                        {nodeInfo?.label}
                    </p>
                </div>
                {canDelete && (
                    <button
                        type="button"
                        title="Delete node"
                        onClick={() => onDeleteNode?.(selectedNodeId)}
                        className="rounded-lg border border-red-200 p-1.5 text-red-500 hover:bg-red-50"
                    >
                        <Trash2 size={13} />
                    </button>
                )}
            </div>

            <div className="flex flex-wrap gap-1 border-b border-slate-200 bg-slate-50 px-2.5 py-2">
                {availableTabs.map((tab) => {
                    const active = resolvedTab === tab.id;
                    return (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setActiveTab?.(tab.id)}
                            className={`rounded-md px-2 py-1 text-[11px] font-semibold transition ${
                                active
                                    ? "bg-white text-[#EA580C] shadow-xs"
                                    : "text-slate-500 hover:text-slate-800"
                            }`}
                        >
                            {tab.label}
                        </button>
                    );
                })}
            </div>

            <div className="studio-canvas-scroll min-h-0 flex-1 overflow-y-auto p-3.5">
                {resolvedTab === "content" && (
                    <ContentProperties
                        schema={schema}
                        nodeData={nodeInfo?.data}
                        onUpdate={handleUpdate}
                    />
                )}
                {resolvedTab === "style" && (
                    <StyleProperties
                        nodeInfo={nodeInfo}
                        nodeData={nodeInfo?.data}
                        schema={schema}
                        studioConfig={studioConfig}
                        onUpdate={handleUpdate}
                        onUpdateTheme={onUpdateTheme}
                    />
                )}
                {resolvedTab === "layout" && (
                    <LayoutProperties
                        schema={schema}
                        nodeInfo={nodeInfo}
                        nodeData={nodeInfo?.data}
                        viewport={viewport}
                        onChangeViewport={onChangeViewport}
                        onUpdate={handleUpdate}
                    />
                )}
                {resolvedTab === "responsive" && (
                    <ResponsiveProperties
                        nodeInfo={nodeInfo}
                        nodeData={nodeInfo?.data}
                        viewport={viewport}
                        onChangeViewport={onChangeViewport}
                        onUpdate={handleUpdate}
                    />
                )}
                {resolvedTab === "data" && (
                    <DataProperties
                        nodeInfo={nodeInfo}
                        nodeData={nodeInfo?.data}
                        onUpdate={handleUpdate}
                    />
                )}
                {resolvedTab === "action" && (
                    <ActionProperties
                        nodeData={nodeInfo?.data}
                        onUpdate={handleUpdate}
                    />
                )}
                {resolvedTab === "advanced" && (
                    <AdvancedProperties
                        nodeInfo={nodeInfo}
                        nodeData={nodeInfo?.data}
                        templateMeta={templateMeta}
                        onUpdateTemplateMeta={setTemplateMeta}
                        onUpdate={handleUpdate}
                    />
                )}
            </div>
        </div>
    );
}
