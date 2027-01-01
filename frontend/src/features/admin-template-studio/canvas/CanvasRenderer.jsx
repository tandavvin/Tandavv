// src/features/admin-template-studio/canvas/CanvasRenderer.jsx

import { useEffect, useMemo, useRef, useState } from "react";
import WebsiteRenderer from "../../templates/runtime/WebsiteRenderer";
import { hasStudioDrag, readStudioDrag } from "./DragDropManager";
import SelectionOverlay from "./SelectionOverlay";
import { applyViewportProjection } from "../utils/treeUtils";

const VIEWPORT_WIDTHS = {
    desktop: "w-full min-h-full",
    tablet: "w-[768px] max-w-full min-h-full",
    mobile: "w-[390px] max-w-full min-h-full",
};

export default function CanvasRenderer({
    templateMeta,
    studioConfig,
    activePage,
    viewport = "desktop",
    selectedNodeId,
    onSelectNode,
    onDropInsert,
    onMoveElement,
    onMutateChildElement,
    onMoveSection,
    onDeleteNode,
}) {
    const [dragOver, setDragOver] = useState(false);
    const canvasRootRef = useRef(null);

    const activeSectionId = useMemo(() => {
        if (!selectedNodeId) return null;
        const parts = selectedNodeId.split(":");
        if (parts[0] === "section" || parts[0] === "element") {
            return parts[2] || null;
        }
        return null;
    }, [selectedNodeId]);

    // Sync Navigator selection -> Canvas scroll position
    useEffect(() => {
        if (!activeSectionId || !canvasRootRef.current) return;
        const targetEl = canvasRootRef.current.querySelector(`#sec-${activeSectionId}`);
        if (targetEl && typeof targetEl.scrollIntoView === "function") {
            targetEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
    }, [activeSectionId]);

    const runtimeSelectedElement = useMemo(() => {
        if (!selectedNodeId) return null;
        const parts = selectedNodeId.split(":");
        if (parts[0] === "element") {
            return {
                type: "child",
                sectionId: parts[2],
                elementId: parts[3],
            };
        }
        if (parts[0] === "section") {
            return {
                type: "section",
                id: parts[2],
            };
        }
        return null;
    }, [selectedNodeId]);

    const projectedConfig = useMemo(() => {
        if (!activePage) return studioConfig;
        const baseProjection = {
            storeName: templateMeta?.name || studioConfig?.navbar?.logoName || "Template",
            templateId: templateMeta?.slug || "business-pro",
            templateVersion: templateMeta?.version || "2.0.0",
            theme: studioConfig?.theme || {},
            navbar: studioConfig?.navbar || {},
            footer: studioConfig?.footer || {},
            pages: studioConfig?.pages || [],
            hero: activePage?.content?.hero || {},
            products: activePage?.content?.products || {},
            about: activePage?.content?.about || {},
            testimonials: activePage?.content?.testimonials || {},
            sections: activePage?.sections || [],
            custom: activePage?.custom || {},
            seo: activePage?.seo || {},
        };
        return applyViewportProjection(baseProjection, viewport);
    }, [activePage, studioConfig, templateMeta, viewport]);

    const canDeleteSelected = Boolean(
        selectedNodeId &&
            selectedNodeId !== "website" &&
            !selectedNodeId.endsWith(":navbar") &&
            !(selectedNodeId.startsWith("page:") && activePage?.isHomePage)
    );

    const canMoveSelected = Boolean(
        selectedNodeId?.startsWith("section:") &&
            activeSectionId &&
            activeSectionId !== "navbar" &&
            activeSectionId !== "footer"
    );

    const selectedOverlayLabel = useMemo(() => {
        if (!selectedNodeId || selectedNodeId === "website") return "My Website";
        const parts = selectedNodeId.split(":");
        if (parts[0] === "page") return `Page · ${activePage?.name || parts[1]}`;
        if (parts[0] === "section") return `Section · ${parts[2]}`;
        if (parts[0] === "element") return `Element · ${parts[3]}`;
        return selectedNodeId;
    }, [selectedNodeId, activePage]);

    const handleDropOnSectionEdge = (payload, anchorSectionId, position) => {
        if (!payload) return;
        if (payload.category && payload.itemId) {
            onDropInsert?.({
                category: payload.category,
                itemId: payload.itemId,
                anchorSectionId,
                position,
            });
        }
    };

    const handleDropIntoContainer = (targetSectionId, payload, beforeElementId = null) => {
        if (!payload || !targetSectionId || !activePage?.id) return;

        if (payload.moveExistingChild || payload.moveExistingSectionElement) {
            onMoveElement?.({
                fromSectionId: payload.fromSectionId,
                elementId: payload.elementId || null,
                toSectionId: targetSectionId,
                beforeElementId,
            });
            return;
        }

        if (payload.category && payload.itemId) {
            onDropInsert?.({
                category: payload.category,
                itemId: payload.itemId,
                targetNodeId: `section:${activePage.id}:${targetSectionId}`,
            });
        }
    };

    return (
        <div
            onDragOver={(e) => {
                if (hasStudioDrag(e)) {
                    e.preventDefault();
                    setDragOver(true);
                }
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
                setDragOver(false);
                const payload = readStudioDrag(e);
                if (!payload || payload.moveExistingChild || payload.moveExistingSectionElement) {
                    return;
                }
                e.preventDefault();
                onDropInsert?.(payload);
            }}
            className="flex flex-1 flex-col items-center overflow-auto bg-slate-200/80 p-4 sm:p-8"
        >
            <SelectionOverlay
                selectedLabel={selectedOverlayLabel}
                canMove={canMoveSelected}
                canDelete={canDeleteSelected}
                onMoveUp={() => onMoveSection?.(activePage?.id, activeSectionId, "up")}
                onMoveDown={() => onMoveSection?.(activePage?.id, activeSectionId, "down")}
                onDelete={() => onDeleteNode?.(selectedNodeId)}
            />

            <div
                ref={canvasRootRef}
                className={`relative overflow-hidden rounded-xl bg-white shadow-2xl transition-all duration-300 ${
                    VIEWPORT_WIDTHS[viewport] || VIEWPORT_WIDTHS.desktop
                } ${dragOver ? "ring-4 ring-[#EA580C]/40" : ""}`}
            >
                <WebsiteRenderer
                    templateSlug={templateMeta?.slug || ""}
                    config={projectedConfig}
                    editor
                    activeSection={activeSectionId}
                    selectedElement={runtimeSelectedElement}
                    onSelectSection={(secId) => {
                        if (!activePage?.id || !secId) return;
                        const secCfg = activePage?.custom?.[secId];
                        if (secCfg?.type === "element" && secCfg?.element?.id) {
                            onSelectNode?.(
                                `element:${activePage.id}:${secId}:${secCfg.element.id}`
                            );
                        } else {
                            onSelectNode?.(`section:${activePage.id}:${secId}`);
                        }
                    }}
                    onSelectChildElement={(secId, child) => {
                        if (!activePage?.id || !secId || !child?.id) return;
                        onSelectNode?.(`element:${activePage.id}:${secId}:${child.id}`);
                    }}
                    onMutateSection={(secId, action) => {
                        if (!activePage?.id || !secId) return;
                        if (action === "up" || action === "down") {
                            onMoveSection?.(activePage.id, secId, action);
                        } else if (action === "delete" || action === "hide") {
                            onDeleteNode?.(`section:${activePage.id}:${secId}`);
                        }
                    }}
                    onMutateContainerChild={(secId, childId, action) => {
                        onMutateChildElement?.(secId, childId, action);
                    }}
                    onDropComponent={handleDropOnSectionEdge}
                    onDropComponentInContainer={handleDropIntoContainer}
                />
            </div>
        </div>
    );
}
