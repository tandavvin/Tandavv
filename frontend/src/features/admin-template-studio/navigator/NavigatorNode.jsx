// src/features/admin-template-studio/navigator/NavigatorNode.jsx

import { useState } from "react";
import {
    ChevronDown,
    ChevronRight,
    FileText,
    Globe,
    Layers,
    Box,
    Square,
    Eye,
    EyeOff,
    Trash2,
} from "lucide-react";
import { getNodeBadge } from "./navigatorUtils";
import { hasStudioDrag, readStudioDrag, startStudioDrag } from "../canvas/DragDropManager";

function NodeIcon({ nodeType, isSelected }) {
    const cls = isSelected ? "text-[#EA580C]" : "text-slate-400";
    switch (nodeType) {
        case "website":
            return <Globe size={14} className={cls} />;
        case "page":
            return <FileText size={14} className={cls} />;
        case "container":
            return <Box size={14} className={cls} />;
        case "section":
            return <Layers size={14} className={cls} />;
        default:
            return <Square size={13} className={cls} />;
    }
}

export default function NavigatorNode({
    node,
    depth = 0,
    expandedIds,
    onToggleExpand,
    selectedNodeId,
    onSelectNode,
    onToggleVisible,
    onDeleteNode,
    onDropOnNode,
}) {
    const [dragOver, setDragOver] = useState(false);

    const hasChildren = Array.isArray(node.children) && node.children.length > 0;
    const isExpanded = expandedIds.has(node.nodeId);
    const isSelected = selectedNodeId === node.nodeId;
    const badge = getNodeBadge(node);
    const canDelete =
        node.nodeType === "element" ||
        node.nodeType === "container" ||
        (node.nodeType === "section" && !node.isCore) ||
        (node.nodeType === "page" && !node.isHomePage);
    const canToggleVisible =
        node.nodeType === "element" ||
        node.nodeType === "container" ||
        (node.nodeType === "section" && node.sectionId !== "navbar");

    const isDraggable = node.nodeType === "element";
    const isContainerDropTarget = node.nodeType === "container" || node.nodeType === "element";

    return (
        <div>
            <div
                style={{ paddingLeft: `${depth * 14 + 8}px` }}
                draggable={isDraggable}
                onDragStart={
                    isDraggable
                        ? (e) => {
                              e.stopPropagation();
                              const isStandalone = node.sectionId?.startsWith("el-");
                              startStudioDrag(
                                  e,
                                  isStandalone
                                      ? {
                                            moveExistingSectionElement: true,
                                            fromSectionId: node.sectionId,
                                        }
                                      : {
                                            moveExistingChild: true,
                                            fromSectionId: node.sectionId,
                                            elementId: node.elementId,
                                        }
                              );
                          }
                        : undefined
                }
                onDragOver={
                    isContainerDropTarget
                        ? (e) => {
                              if (hasStudioDrag(e)) {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  setDragOver(true);
                              }
                          }
                        : undefined
                }
                onDragLeave={() => setDragOver(false)}
                onDrop={
                    isContainerDropTarget
                        ? (e) => {
                              setDragOver(false);
                              const payload = readStudioDrag(e);
                              if (!payload) return;
                              e.preventDefault();
                              e.stopPropagation();
                              onDropOnNode?.(node, payload);
                          }
                        : undefined
                }
                className={`group flex items-center gap-1.5 rounded-lg py-1.5 pr-2 text-xs transition cursor-pointer ${
                    dragOver
                        ? "bg-orange-100 ring-1 ring-[#EA580C]"
                        : isSelected
                        ? "bg-orange-50 font-semibold text-[#EA580C]"
                        : "text-slate-700 hover:bg-slate-100"
                }`}
                onClick={() => onSelectNode?.(node.nodeId)}
            >
                {hasChildren ? (
                    <button
                        type="button"
                        aria-label={isExpanded ? "Collapse" : "Expand"}
                        onClick={(e) => {
                            e.stopPropagation();
                            onToggleExpand?.(node.nodeId);
                        }}
                        className="flex h-4 w-4 shrink-0 items-center justify-center rounded text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                    >
                        {isExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                    </button>
                ) : (
                    <span className="h-4 w-4 shrink-0" />
                )}

                <NodeIcon nodeType={node.nodeType} isSelected={isSelected} />

                <span
                    className={`min-w-0 flex-1 truncate ${
                        node.visible === false ? "opacity-50 line-through" : ""
                    }`}
                >
                    {node.label}
                </span>

                {badge && (
                    <span className="hidden rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 group-hover:hidden sm:inline-block">
                        {badge}
                    </span>
                )}

                <div className="hidden shrink-0 items-center gap-0.5 group-hover:flex">
                    {canToggleVisible && (
                        <button
                            type="button"
                            title={node.visible === false ? "Show" : "Hide"}
                            onClick={(e) => {
                                e.stopPropagation();
                                onToggleVisible?.(node);
                            }}
                            className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                        >
                            {node.visible === false ? <EyeOff size={12} /> : <Eye size={12} />}
                        </button>
                    )}
                    {canDelete && (
                        <button
                            type="button"
                            title="Delete"
                            onClick={(e) => {
                                e.stopPropagation();
                                onDeleteNode?.(node.nodeId);
                            }}
                            className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                            <Trash2 size={12} />
                        </button>
                    )}
                </div>
            </div>

            {hasChildren && isExpanded && (
                <div className="space-y-0.5">
                    {node.children.map((child) => (
                        <NavigatorNode
                            key={child.nodeId}
                            node={child}
                            depth={depth + 1}
                            expandedIds={expandedIds}
                            onToggleExpand={onToggleExpand}
                            selectedNodeId={selectedNodeId}
                            onSelectNode={onSelectNode}
                            onToggleVisible={onToggleVisible}
                            onDeleteNode={onDeleteNode}
                            onDropOnNode={onDropOnNode}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
