// src/features/admin-template-studio/canvas/CanvasRenderer.jsx
//
// Combines the 4 stacked visual designer layers:
// 1. Viewport Container + 2. GPU Infinite Stage (CanvasViewport.jsx)
// 3. Isolated Artboard Frames (single page or multi-page horizontal row with gap: 64px,
//    container-type: inline-size, target widths 1440/768/390px, and Viewport Culling)
// 4. Screen-Space SelectionOverlay (ResizeObserver + getBoundingClientRect + smart guides)

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Minimize2, Home, FileText } from "lucide-react";
import WebsiteRenderer from "../../templates/runtime/WebsiteRenderer";
import {
    hasStudioDrag,
    hitTestContainerDrop,
    readStudioDrag,
} from "./DragDropManager";
import SelectionOverlay from "./SelectionOverlay";
import MultiSelection from "./MultiSelection";
import CanvasToolbar from "./CanvasToolbar";
import CanvasViewport from "./CanvasViewport";
import { isArtboardInViewport } from "./canvasMath";
import { applyViewportProjection } from "../utils/treeUtils";

import {
    patchNodeLayoutForViewport,
    resolveNodeLayoutForViewport,
} from "../utils/layoutEngine";

const VIEWPORT_TARGET_PX = {
    desktop: 1440,
    tablet: 768,
    mobile: 390,
};

function buildArtboardProjection({ page, studioConfig, templateMeta, viewport }) {
    const nav = studioConfig?.navbar || {};
    const hasExplicitLinks = Array.isArray(nav.navLinks) && nav.navLinks.length > 0;
    const visiblePages = (studioConfig?.pages || []).filter((p) => p.showInNav !== false);
    const pageLinks = visiblePages.map((p) => ({
        name: p.name || "Page",
        href: p.slug || "/",
    }));
    const derivedNavbar = {
        ...nav,
        navLinks: hasExplicitLinks ? nav.navLinks : pageLinks,
    };

    const baseProjection = {
        storeName: templateMeta?.name || studioConfig?.navbar?.logoName || "Template",
        templateId: templateMeta?.slug || "business-pro",
        templateVersion: templateMeta?.version || "2.0.0",
        theme: studioConfig?.theme || {},
        navbar: derivedNavbar,
        footer: studioConfig?.footer || {},
        pages: studioConfig?.pages || [],
        hero: page?.content?.hero || {},
        products: page?.content?.products || {},
        about: page?.content?.about || {},
        testimonials: page?.content?.testimonials || {},
        sections: page?.sections || [],
        custom: page?.custom || {},
        seo: page?.seo || {},
    };
    return applyViewportProjection(baseProjection, viewport);
}

export default function CanvasRenderer({
    templateMeta,
    studioConfig,
    activePage,
    viewport = "desktop",
    zoom = 100,
    onChangeZoom,
    panX = 24,
    panY = 24,
    onChangePanX,
    onChangePanY,
    panMode = false,
    onTogglePanMode,
    artboardView = "all",
    onToggleArtboardView,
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
    onUpdateSelectedNode,
    onCopySelected,
    onPasteClipboard,
    onDuplicateSelected,
    onSaveSectionToLibrary,
    onDeleteNode,
    onDeleteSelectedNodes,
}) {
    const [dragOver, setDragOver] = useState(false);
    const [dropHit, setDropHit] = useState(null);
    const [customWidth, setCustomWidth] = useState(null);
    const [culledPageIds, setCulledPageIds] = useState(() => new Set());

    const viewportElRef = useRef(null);
    const stageRef = useRef(null);

    const activeSectionId = useMemo(() => {
        if (!selectedNodeId) return null;
        const parts = selectedNodeId.split(":");
        if (parts[0] === "section" || parts[0] === "element") {
            return parts[2] || null;
        }
        return null;
    }, [selectedNodeId]);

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

    const handleChangeTransform = useCallback(
        (next) => {
            if (typeof next?.panX === "number") onChangePanX?.(next.panX);
            if (typeof next?.panY === "number") onChangePanY?.(next.panY);
            if (typeof next?.zoom === "number") onChangeZoom?.(next.zoom);
        },
        [onChangePanX, onChangePanY, onChangeZoom]
    );

    const artboardWidthPx = customWidth || VIEWPORT_TARGET_PX[viewport] || 1440;

    // Fit artboard cleanly inside visible workspace
    const handleFitToScreen = useCallback(() => {
        const vp = viewportElRef.current;
        const availW = vp?.clientWidth || 960;
        const pad = 48;
        const fitRatio = Math.max(0.25, Math.min(1, (availW - pad) / artboardWidthPx));
        const nextZoom = Math.round(fitRatio * 100);
        const scaledW = artboardWidthPx * (nextZoom / 100);
        const centeredX = Math.max(16, Math.round((availW - scaledW) / 2));
        handleChangeTransform({ panX: centeredX, panY: 28, zoom: nextZoom });
    }, [artboardWidthPx, handleChangeTransform]);

    const handleResetPan = useCallback(() => {
        setCustomWidth(null);
        const vp = viewportElRef.current;
        const availW = vp?.clientWidth || 960;
        const targetW = VIEWPORT_TARGET_PX[viewport] || 1440;
        const centeredX = Math.max(24, Math.round((availW - targetW) / 2));
        handleChangeTransform({ panX: centeredX, panY: 28, zoom: 100 });
    }, [handleChangeTransform, viewport]);

    // Sync Navigator selection -> pan viewport smoothly so selected section stays visible
    useEffect(() => {
        if (!activeSectionId || !viewportElRef.current || !activePage?.id) return;
        const vp = viewportElRef.current;
        const targetEl = vp.querySelector(
            `[data-artboard-id="${activePage.id}"] #sec-${activeSectionId}`
        );
        if (!targetEl) return;
        const vpRect = vp.getBoundingClientRect();
        const elRect = targetEl.getBoundingClientRect();

        let nextPanX = panX;
        let nextPanY = panY;
        const margin = 48;

        if (elRect.top < vpRect.top + margin) {
            nextPanY += vpRect.top + margin - elRect.top;
        } else if (elRect.bottom > vpRect.bottom - margin && elRect.height < vpRect.height) {
            nextPanY -= elRect.bottom - (vpRect.bottom - margin);
        }

        if (elRect.left < vpRect.left + 16) {
            nextPanX += vpRect.left + 24 - elRect.left;
        } else if (elRect.right > vpRect.right - 16 && elRect.width < vpRect.width) {
            nextPanX -= elRect.right - (vpRect.right - 24);
        }

        if (nextPanX !== panX || nextPanY !== panY) {
            handleChangeTransform({ panX: Math.round(nextPanX), panY: Math.round(nextPanY), zoom });
        }
        // Only run when section or page selection changes, not on continuous pan
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeSectionId, activePage?.id]);

    // Viewport Culling in Multi-Artboard mode
    useEffect(() => {
        const vp = viewportElRef.current;
        if (!vp || artboardView !== "all") {
            setCulledPageIds(new Set());
            return;
        }
        const vpRect = vp.getBoundingClientRect();
        const nextCulled = new Set();
        const frames = vp.querySelectorAll("[data-artboard-id]");
        for (const frame of frames) {
            const pid = frame.getAttribute("data-artboard-id");
            if (!pid || pid === activePage?.id) continue;
            const visible = isArtboardInViewport({
                artboardRect: frame.getBoundingClientRect(),
                viewportRect: vpRect,
                margin: 320,
            });
            if (!visible) nextCulled.add(pid);
        }
        setCulledPageIds(nextCulled);
    }, [artboardView, panX, panY, zoom, activePage?.id, studioConfig?.pages?.length]);

    // Escape closes fullscreen interactive preview
    useEffect(() => {
        if (!isFullscreenPreview) return undefined;
        const onKey = (e) => {
            if (e.key === "Escape") onToggleFullscreen?.(false);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [isFullscreenPreview, onToggleFullscreen]);

    const visibleArtboardPages = useMemo(() => {
        const all = Array.isArray(studioConfig?.pages) ? studioConfig.pages : [];
        if (artboardView === "all") return all;
        return activePage ? [activePage] : all.slice(0, 1);
    }, [activePage, artboardView, studioConfig]);

    const fullscreenConfig = useMemo(
        () =>
            buildArtboardProjection({
                page: activePage,
                studioConfig,
                templateMeta,
                viewport,
            }),
        [activePage, studioConfig, templateMeta, viewport]
    );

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

    const handleResizeBox = useCallback(
        (boxPatch) => {
            if (!selectedNodeId || !boxPatch) return;
            onUpdateSelectedNode?.(selectedNodeId, (target) => {
                patchNodeLayoutForViewport(target, viewport, boxPatch);
            });
        },
        [onUpdateSelectedNode, selectedNodeId, viewport]
    );

    const handleRepositionElement = useCallback(
        ({ deltaX, deltaY }) => {
            if (!selectedNodeId) return;
            onUpdateSelectedNode?.(selectedNodeId, (target) => {
                const cur = resolveNodeLayoutForViewport(target, viewport);
                const nextX = Math.round(Number(cur.x || 0) + deltaX);
                const nextY = Math.round(Number(cur.y || 0) + deltaY);
                patchNodeLayoutForViewport(target, viewport, {
                    mode: "absolute",
                    x: nextX,
                    y: nextY,
                });
            });
        },
        [onUpdateSelectedNode, selectedNodeId, viewport]
    );

    const canReposition = Boolean(selectedNodeId?.startsWith("element:"));

    const handleDropOnSectionEdge = (pageId) => (payload, anchorSectionId, position) => {
        if (!payload) return;
        setDropHit(null);
        setDragOver(false);
        if (pageId && pageId !== activePage?.id) {
            onSelectNode?.(`page:${pageId}`);
        }
        if (payload.category && payload.itemId) {
            onDropInsert?.({
                category: payload.category,
                itemId: payload.itemId,
                anchorSectionId,
                position,
            });
        }
    };

    const handleDropIntoContainer = (pageId) => (
        targetSectionId,
        payload,
        beforeElementId = null
    ) => {
        if (!payload || !targetSectionId) return;
        const targetPid = pageId || activePage?.id;
        if (!targetPid) return;
        setDropHit(null);
        setDragOver(false);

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
                targetNodeId: `section:${targetPid}:${targetSectionId}`,
            });
        }
    };

    const handleViewportDragOver = (e) => {
        if (!hasStudioDrag(e)) return;
        e.preventDefault();
        setDragOver(true);

        const hit = hitTestContainerDrop({
            clientX: e.clientX,
            clientY: e.clientY,
            viewportEl: viewportElRef.current,
        });
        setDropHit(hit);
    };

    const handleViewportDragLeave = (e) => {
        if (e.currentTarget === e.target) {
            setDragOver(false);
            setDropHit(null);
        }
    };

    const handleViewportDrop = (e) => {
        setDragOver(false);
        const currentHit =
            dropHit ||
            hitTestContainerDrop({
                clientX: e.clientX,
                clientY: e.clientY,
                viewportEl: viewportElRef.current,
            });
        setDropHit(null);

        const payload = readStudioDrag(e);
        if (!payload) return;
        e.preventDefault();

        if (currentHit?.kind === "container" && currentHit.containerId) {
            handleDropIntoContainer(activePage?.id)(
                currentHit.containerId,
                payload,
                currentHit.beforeElementId || null
            );
            return;
        }

        if (payload.moveExistingChild || payload.moveExistingSectionElement) {
            return;
        }

        if (currentHit?.kind === "section" && currentHit.sectionId) {
            onDropInsert?.({
                ...payload,
                anchorSectionId: currentHit.sectionId,
                position: currentHit.position || "after",
            });
            return;
        }

        onDropInsert?.(payload);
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
                            config={fullscreenConfig}
                            editor={false}
                        />
                    </div>
                </div>
            )}

            <CanvasToolbar
                activePage={activePage}
                viewport={viewport}
                customWidth={customWidth}
                artboardView={artboardView}
                onToggleArtboardView={() =>
                    onToggleArtboardView?.((v) => (v === "all" ? "single" : "all"))
                }
                panMode={panMode}
                onTogglePanMode={() => onTogglePanMode?.((v) => !v)}
                onResetPan={handleResetPan}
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

            {selectedNodeIds.length > 1 && (
                <div className="border-b border-slate-200 bg-slate-900 px-3 py-1.5">
                    <MultiSelection
                        count={selectedNodeIds.length}
                        onCopy={() => onCopySelected?.()}
                        onDuplicate={() => onDuplicateSelected?.()}
                        onDelete={() => onDeleteSelectedNodes?.()}
                        onClear={() => onClearMultiSelection?.()}
                    />
                </div>
            )}

            {/* Stacked Layers 1 (Viewport), 2 (Infinite Stage), 3 (Artboards), 4 (Screen-Space Overlay) */}
            <CanvasViewport
                viewportElRef={viewportElRef}
                stageRef={stageRef}
                panX={panX}
                panY={panY}
                zoom={zoom}
                panMode={panMode}
                showRulers={showRulers}
                showGrid={showGrid}
                snapToGrid={snapToGrid}
                dragOver={dragOver}
                onChangeTransform={handleChangeTransform}
                onDragOver={handleViewportDragOver}
                onDragLeave={handleViewportDragLeave}
                onDrop={handleViewportDrop}
                overlayLayer={
                    selectedNodeIds.length <= 1 ? (
                        <SelectionOverlay
                            viewportElRef={viewportElRef}
                            selectedNodeId={selectedNodeId}
                            selectedLabel={selectedOverlayLabel}
                            zoom={zoom}
                            panX={panX}
                            panY={panY}
                            snapToGrid={snapToGrid}
                            dropIndicatorRect={dropHit?.indicatorRect || null}
                            canCopy={canCopySelected}
                            canSaveToLibrary={canSaveLibrary}
                            canMove={canMoveSelected}
                            canReposition={canReposition}
                            canDelete={canDeleteSelected}
                            onCopy={() => onCopySelected?.()}
                            onDuplicate={() => onDuplicateSelected?.()}
                            onSaveToLibrary={() => onSaveSectionToLibrary?.(activeSectionId)}
                            onReposition={handleRepositionElement}
                            onMoveUp={() =>
                                onMoveSection?.(activePage?.id, activeSectionId, "up")
                            }
                            onMoveDown={() =>
                                onMoveSection?.(activePage?.id, activeSectionId, "down")
                            }
                            onDelete={() => onDeleteNode?.(selectedNodeId)}
                            onResizeWidth={
                                selectedNodeId?.startsWith("page:")
                                    ? (nextW) => setCustomWidth(nextW)
                                    : undefined
                            }
                            onResizeBox={
                                selectedNodeId?.startsWith("element:") ||
                                selectedNodeId?.startsWith("section:")
                                    ? handleResizeBox
                                    : undefined
                            }
                        />
                    ) : null
                }
            >
                {/* Layer 3: Multi-Artboard / Isolated Artboard Frames Row (gap: 64px) */}
                <div className="flex items-start gap-16 pb-24">
                    {visibleArtboardPages.map((page) => {
                        const isActivePage = page.id === activePage?.id;
                        const isCulled = culledPageIds.has(page.id);
                        const pageProjection = buildArtboardProjection({
                            page,
                            studioConfig,
                            templateMeta,
                            viewport,
                        });

                        return (
                            <div
                                key={page.id}
                                className="flex shrink-0 flex-col"
                            >
                                {/* Clickable Artboard Title Header */}
                                <button
                                    type="button"
                                    onClick={() => onSelectNode?.(`page:${page.id}`)}
                                    className={`mb-2.5 flex items-center justify-between gap-3 rounded-lg px-2.5 py-1 text-left transition ${
                                        isActivePage
                                            ? "bg-orange-50 text-[#EA580C] ring-1 ring-orange-200"
                                            : "text-slate-600 hover:bg-white/80 hover:text-slate-900"
                                    }`}
                                >
                                    <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                                        {page.isHomePage ? (
                                            <Home size={12} />
                                        ) : (
                                            <FileText size={12} />
                                        )}
                                        {page.name}
                                    </span>
                                    <span className="font-mono text-[11px] opacity-75">
                                        {page.slug} · {artboardWidthPx}px
                                    </span>
                                </button>

                                {/* Artboard Container with container-type: inline-size */}
                                <div
                                    data-artboard-id={page.id}
                                    style={{
                                        width: `${artboardWidthPx}px`,
                                        containerType: "inline-size",
                                    }}
                                    className={`relative min-h-[720px] overflow-x-clip rounded-xl bg-white shadow-2xl transition-shadow ${
                                        isActivePage
                                            ? "ring-2 ring-[#EA580C]/40"
                                            : "ring-1 ring-slate-300/80"
                                    }`}
                                >
                                    {isCulled ? (
                                        <div className="flex h-[720px] flex-col items-center justify-center bg-slate-50 text-slate-400">
                                            <p className="text-sm font-semibold">{page.name}</p>
                                            <p className="text-xs">
                                                Off-screen artboard (pan into view to render)
                                            </p>
                                        </div>
                                    ) : (
                                        <WebsiteRenderer
                                            templateSlug={templateMeta?.slug || ""}
                                            config={pageProjection}
                                            editor
                                            activeSection={isActivePage ? activeSectionId : null}
                                            selectedElement={
                                                isActivePage ? runtimeSelectedElement : null
                                            }
                                            onSelectSection={(secId, info = {}) => {
                                                const shiftKey = Boolean(info?.shiftKey);
                                                const secCfg = page?.custom?.[secId];
                                                if (
                                                    !shiftKey &&
                                                    secCfg?.type === "element" &&
                                                    secCfg?.element?.id
                                                ) {
                                                    onSelectNode?.(
                                                        `element:${page.id}:${secId}:${secCfg.element.id}`,
                                                        { shiftKey }
                                                    );
                                                } else {
                                                    onSelectNode?.(
                                                        `section:${page.id}:${secId}`,
                                                        { shiftKey }
                                                    );
                                                }
                                            }}
                                            onSelectChildElement={(secId, child) => {
                                                if (!secId || !child?.id) return;
                                                if (secId === "navbar" && child.__parentGroupId) {
                                                    onSelectNode?.(
                                                        `element:${page.id}:navbar:${child.__parentGroupId}:${child.id}`
                                                    );
                                                    return;
                                                }
                                                onSelectNode?.(
                                                    `element:${page.id}:${secId}:${child.id}`
                                                );
                                            }}
                                            onMutateSection={(secId, action) => {
                                                if (!secId) return;
                                                if (action === "up" || action === "down") {
                                                    onMoveSection?.(page.id, secId, action);
                                                } else if (action === "duplicate") {
                                                    onDuplicateSelected?.(
                                                        `section:${page.id}:${secId}`
                                                    );
                                                } else if (action === "delete" || action === "hide") {
                                                    onDeleteNode?.(`section:${page.id}:${secId}`);
                                                }
                                            }}
                                            onMutateContainerChild={(secId, childId, action) => {
                                                onMutateChildElement?.(secId, childId, action);
                                            }}
                                            onDropComponent={handleDropOnSectionEdge(page.id)}
                                            onDropComponentInContainer={handleDropIntoContainer(
                                                page.id
                                            )}
                                        />
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </CanvasViewport>
        </>
    );
}
