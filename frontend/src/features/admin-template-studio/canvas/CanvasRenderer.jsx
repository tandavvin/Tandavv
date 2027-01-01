// src/features/admin-template-studio/canvas/CanvasRenderer.jsx

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUp } from "lucide-react";
import WebsiteRenderer from "../../templates/runtime/WebsiteRenderer";
import { hasStudioDrag, readStudioDrag } from "./DragDropManager";
import SelectionOverlay from "./SelectionOverlay";
import { applyViewportProjection } from "../utils/treeUtils";

const VIEWPORT_WIDTHS = {
    desktop: "w-full min-w-[320px] min-h-[680px]",
    tablet: "w-[768px] min-h-[680px]",
    mobile: "w-[390px] min-h-[680px]",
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
    const [showScrollTop, setShowScrollTop] = useState(false);
    const scrollContainerRef = useRef(null);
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

    const handleCanvasScroll = () => {
        const el = scrollContainerRef.current;
        if (!el) return;
        setShowScrollTop(el.scrollTop > 240);
    };

    const handleDragOverAutoScroll = (e) => {
        if (!hasStudioDrag(e)) return;
        e.preventDefault();
        setDragOver(true);

        const scroller = scrollContainerRef.current;
        if (!scroller) return;
        const rect = scroller.getBoundingClientRect();
        const edge = 64;
        if (e.clientY - rect.top < edge) {
            scroller.scrollTop -= 14;
        } else if (rect.bottom - e.clientY < edge) {
            scroller.scrollTop += 14;
        }
    };

    return (
        <div
            ref={scrollContainerRef}
            onScroll={handleCanvasScroll}
            onDragOver={handleDragOverAutoScroll}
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
            className="studio-canvas-scroll relative min-h-0 flex-1 overflow-y-scroll overflow-x-auto bg-slate-200/80"
        >
            <div className="min-h-full min-w-full p-4 pb-16 sm:p-8 sm:pb-20">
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
                    className={`relative mx-auto shrink-0 overflow-x-clip rounded-xl bg-white shadow-2xl transition-[width] duration-300 ${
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

                {showScrollTop && (
                    <div className="pointer-events-none sticky bottom-4 z-30 mt-4 flex justify-end">
                        <button
                            type="button"
                            aria-label="Scroll canvas to top"
                            onClick={() =>
                                scrollContainerRef.current?.scrollTo({
                                    top: 0,
                                    behavior: "smooth",
                                })
                            }
                            className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/95 px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-lg backdrop-blur transition hover:border-orange-300 hover:text-[#EA580C]"
                        >
                            <ArrowUp size={13} />
                            Top
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
