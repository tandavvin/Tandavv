// src/features/admin-template-studio/canvas/CanvasRenderer.jsx

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUp, Minimize2 } from "lucide-react";
import WebsiteRenderer from "../../templates/runtime/WebsiteRenderer";
import { hasStudioDrag, readStudioDrag } from "./DragDropManager";
import SelectionOverlay from "./SelectionOverlay";
import MultiSelection from "./MultiSelection";
import CanvasToolbar from "./CanvasToolbar";
import CanvasViewport from "./CanvasViewport";
import { applyViewportProjection } from "../utils/treeUtils";

const VIEWPORT_WIDTHS = {
    desktop: "w-full min-w-[320px]",
    tablet: "w-[768px]",
    mobile: "w-[390px]",
};

const VIEWPORT_TARGET_PX = {
    desktop: 1440,
    tablet: 768,
    mobile: 390,
};

export default function CanvasRenderer({
    templateMeta,
    studioConfig,
    activePage,
    viewport = "desktop",
    onChangeViewport,
    zoom = 100,
    onChangeZoom,
    showRulers = false,
    onToggleRulers,
    showGrid = false,
    onToggleGrid,
    snapToGrid = true,
    onToggleSnap,
    isFullscreenPreview = false,
    onToggleFullscreen,
    clipboard,
    selectedNodeId,
    selectedNodeIds = [],
    onSelectNode,
    onClearMultiSelection,
    onDropInsert,
    onMoveElement,
    onMutateChildElement,
    onMoveSection,
    onCopySelected,
    onPasteClipboard,
    onDuplicateSelected,
    onSaveSectionToLibrary,
    onDeleteNode,
    onDeleteSelectedNodes,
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

    // Escape closes fullscreen interactive preview
    useEffect(() => {
        if (!isFullscreenPreview) return undefined;
        const onKey = (e) => {
            if (e.key === "Escape") onToggleFullscreen?.(false);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [isFullscreenPreview, onToggleFullscreen]);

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

    // Build navbar navigation links dynamically from visible pages unless manually customized
    const derivedNavbar = useMemo(() => {
        const nav = studioConfig?.navbar || {};
        if (Array.isArray(nav.navLinks) && nav.navLinks.length > 0 && nav.syncWithPages === false) {
            return nav;
        }
        const visiblePages = (studioConfig?.pages || []).filter((p) => p.showInNav !== false);
        const pageLinks = visiblePages.map((p) => ({
            label: p.name || "Page",
            href: p.slug || "/",
        }));
        return {
            ...nav,
            navLinks:
                Array.isArray(nav.navLinks) && nav.navLinks.length > 0 && !studioConfig?.pages?.length
                    ? nav.navLinks
                    : pageLinks,
        };
    }, [studioConfig?.navbar, studioConfig?.pages]);

    const projectedConfig = useMemo(() => {
        if (!activePage) return studioConfig;
        const baseProjection = {
            storeName: templateMeta?.name || studioConfig?.navbar?.logoName || "Template",
            templateId: templateMeta?.slug || "business-pro",
            templateVersion: templateMeta?.version || "2.0.0",
            theme: studioConfig?.theme || {},
            navbar: derivedNavbar,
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
    }, [activePage, derivedNavbar, studioConfig, templateMeta, viewport]);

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

    const canCopySelected = Boolean(
        selectedNodeId &&
            selectedNodeId !== "website" &&
            !selectedNodeId.endsWith(":navbar") &&
            !selectedNodeId.endsWith(":footer")
    );

    const canSaveLibrary = Boolean(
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

    const handleFitToScreen = () => {
        const availWidth = scrollContainerRef.current?.clientWidth || 1000;
        const targetPx = VIEWPORT_TARGET_PX[viewport] || 1440;
        const pct = Math.max(50, Math.min(100, Math.floor(((availWidth - 48) / targetPx) * 100)));
        onChangeZoom?.(pct);
    };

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
        const el = canvasRootRef.current;
        if (!el) return;
        setShowScrollTop(el.scrollTop > 240);
    };

    const handleDragOverAutoScroll = (e) => {
        if (!hasStudioDrag(e)) return;
        e.preventDefault();
        setDragOver(true);

        const scroller = canvasRootRef.current || scrollContainerRef.current;
        if (!scroller) return;
        const rect = scroller.getBoundingClientRect();
        const edge = 64;
        if (e.clientY - rect.top < edge) {
            scroller.scrollTop -= 14;
        } else if (rect.bottom - e.clientY < edge) {
            scroller.scrollTop += 14;
        }
    };

    const handleSelectSectionOnCanvas = (secId, info = {}) => {
        if (!activePage?.id || !secId) return;
        const shiftKey = Boolean(info?.shiftKey);
        const secCfg = activePage?.custom?.[secId];
        if (!shiftKey && secCfg?.type === "element" && secCfg?.element?.id) {
            onSelectNode?.(`element:${activePage.id}:${secId}:${secCfg.element.id}`, { shiftKey });
        } else {
            onSelectNode?.(`section:${activePage.id}:${secId}`, { shiftKey });
        }
    };

    return (
        <>
            {isFullscreenPreview && (
                <div className="fixed inset-0 z-[95] flex flex-col bg-slate-950">
                    <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900 px-4 py-2.5 text-xs text-white">
                        <div className="flex items-center gap-2">
                            <span className="font-bold">{templateMeta?.name}</span>
                            <span className="text-slate-400">
                                · {activePage?.name || "Home"} ({activePage?.slug || "/"})
                            </span>
                        </div>
                        <button
                            type="button"
                            onClick={() => onToggleFullscreen?.(false)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700"
                        >
                            <Minimize2 size={13} />
                            Exit Fullscreen (Esc)
                        </button>
                    </div>
                    <div className="studio-canvas-scroll min-h-0 flex-1 overflow-y-scroll overflow-x-auto bg-white">
                        <WebsiteRenderer
                            templateSlug={templateMeta?.slug || ""}
                            config={projectedConfig}
                            editor={false}
                        />
                    </div>
                </div>
            )}

            <CanvasToolbar
                activePage={activePage}
                viewport={viewport}
                onChangeViewport={onChangeViewport}
                zoom={zoom}
                onChangeZoom={onChangeZoom}
                onFitToScreen={handleFitToScreen}
                showRulers={showRulers}
                onToggleRulers={() => onToggleRulers?.((v) => !v)}
                showGrid={showGrid}
                onToggleGrid={() => onToggleGrid?.((v) => !v)}
                snapToGrid={snapToGrid}
                onToggleSnap={() => onToggleSnap?.((v) => !v)}
                selectedCount={selectedNodeIds.length}
                clipboardKind={clipboard?.kind || null}
                onPaste={() => onPasteClipboard?.()}
                onOpenFullscreen={() => onToggleFullscreen?.(true)}
            />

            <div
                ref={scrollContainerRef}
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
                className="studio-canvas-scroll relative flex min-h-0 flex-1 flex-col overflow-auto bg-slate-200/80 p-3 sm:p-5"
            >
                {selectedNodeIds.length > 1 ? (
                    <MultiSelection
                        count={selectedNodeIds.length}
                        onCopy={() => onCopySelected?.()}
                        onDuplicate={() => onDuplicateSelected?.()}
                        onDelete={() => onDeleteSelectedNodes?.()}
                        onClear={() => onClearMultiSelection?.()}
                    />
                ) : (
                    <SelectionOverlay
                        selectedLabel={selectedOverlayLabel}
                        canCopy={canCopySelected}
                        canSaveToLibrary={canSaveLibrary}
                        canMove={canMoveSelected}
                        canDelete={canDeleteSelected}
                        onCopy={() => onCopySelected?.()}
                        onDuplicate={() => onDuplicateSelected?.()}
                        onSaveToLibrary={() => onSaveSectionToLibrary?.(activeSectionId)}
                        onMoveUp={() => onMoveSection?.(activePage?.id, activeSectionId, "up")}
                        onMoveDown={() => onMoveSection?.(activePage?.id, activeSectionId, "down")}
                        onDelete={() => onDeleteNode?.(selectedNodeId)}
                    />
                )}

                <CanvasViewport
                    viewportWidthClass={VIEWPORT_WIDTHS[viewport] || VIEWPORT_WIDTHS.desktop}
                    zoom={zoom}
                    showRulers={showRulers}
                    showGrid={showGrid}
                    snapToGrid={snapToGrid}
                    dragOver={dragOver}
                    canvasRootRef={canvasRootRef}
                    onScroll={handleCanvasScroll}
                >
                    <WebsiteRenderer
                        templateSlug={templateMeta?.slug || ""}
                        config={projectedConfig}
                        editor
                        activeSection={activeSectionId}
                        selectedElement={runtimeSelectedElement}
                        onSelectSection={handleSelectSectionOnCanvas}
                        onSelectChildElement={(secId, child) => {
                            if (!activePage?.id || !secId || !child?.id) return;
                            onSelectNode?.(`element:${activePage.id}:${secId}:${child.id}`);
                        }}
                        onMutateSection={(secId, action) => {
                            if (!activePage?.id || !secId) return;
                            if (action === "up" || action === "down") {
                                onMoveSection?.(activePage.id, secId, action);
                            } else if (action === "duplicate") {
                                onDuplicateSelected?.(`section:${activePage.id}:${secId}`);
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

                    {showScrollTop && (
                        <div className="pointer-events-none sticky bottom-4 z-30 flex justify-end px-4 pb-3">
                            <button
                                type="button"
                                aria-label="Scroll template to top"
                                onClick={() =>
                                    canvasRootRef.current?.scrollTo({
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
                </CanvasViewport>
            </div>
        </>
    );
}
