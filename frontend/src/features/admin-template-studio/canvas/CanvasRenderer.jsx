// src/features/admin-template-studio/canvas/CanvasRenderer.jsx
//
// Combines the 4 stacked visual designer layers:
// 1. Viewport Container + 2. GPU Infinite Stage (CanvasViewport.jsx)
// 3. Isolated Artboard Frames (single page or multi-page horizontal row with gap: 64px,
//    container-type: inline-size, target widths 1440/768/390px, and Viewport Culling)
// 4. Screen-Space SelectionOverlay (ResizeObserver + getBoundingClientRect + smart guides)

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Minimize2, Home, FileText, ChevronRight, ArrowUpLeft } from "lucide-react";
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
import {
    computeConstrainedDrag,
    isArtboardInViewport,
    parseCssLengthPx,
} from "./canvasMath";
import { applyViewportProjection, getStudioNodeData } from "../utils/treeUtils";

import {
    getNodeBreadcrumbTrail,
    getParentNodeId,
    patchNodeLayoutForViewport,
    resolveEffectivePosition,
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
    onBeginInteraction,
    onPreviewSelectedNode,
    onCommitInteraction,
    onCancelInteraction,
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
    const directDragRef = useRef(null);
    const suppressNextClickRef = useRef(false);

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
                elementId: parts[4] || parts[3],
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

    const selectedNodeData = useMemo(
        () => getStudioNodeData(studioConfig, selectedNodeId),
        [selectedNodeId, studioConfig]
    );

    const selectedNodeLayout = useMemo(
        () =>
            selectedNodeData
                ? resolveNodeLayoutForViewport(selectedNodeData, viewport)
                : null,
        [selectedNodeData, viewport]
    );

    const parentNodeId = useMemo(
        () => getParentNodeId(selectedNodeId),
        [selectedNodeId]
    );

    const breadcrumbTrail = useMemo(
        () =>
            getNodeBreadcrumbTrail(
                studioConfig,
                selectedNodeId,
                templateMeta?.name || "Website"
            ),
        [selectedNodeId, studioConfig, templateMeta?.name]
    );

    const handleResizeBox = useCallback(
        (boxPatch) => {
            if (!selectedNodeId || !boxPatch) return;
            const updater = onPreviewSelectedNode || onUpdateSelectedNode;
            updater?.(selectedNodeId, (target) => {
                patchNodeLayoutForViewport(target, viewport, boxPatch);
            });
        },
        [onPreviewSelectedNode, onUpdateSelectedNode, selectedNodeId, viewport]
    );

    const handleRepositionElement = useCallback(
        ({ x, y }, overrideNodeId = null) => {
            const targetId = overrideNodeId || selectedNodeId;
            if (!targetId) return;
            const updater = onPreviewSelectedNode || onUpdateSelectedNode;
            updater?.(targetId, (target) => {
                const cur = resolveNodeLayoutForViewport(target, viewport);
                const nextPos =
                    cur.position && cur.position !== "static"
                        ? cur.position
                        : "absolute";
                patchNodeLayoutForViewport(target, viewport, {
                    mode: nextPos === "absolute" ? "absolute" : cur.mode || "flex",
                    position: nextPos,
                    x,
                    y,
                    left: `${x}px`,
                    top: `${y}px`,
                });
            });
        },
        [onPreviewSelectedNode, onUpdateSelectedNode, selectedNodeId, viewport]
    );

    const canReposition = Boolean(selectedNodeId?.startsWith("element:"));

    useEffect(() => {
        const onKeyDown = (e) => {
            if (e.key === "Escape" && directDragRef.current) {
                e.preventDefault();
                e.stopPropagation();
                directDragRef.current = null;
                suppressNextClickRef.current = false;
                onCancelInteraction?.();
            }
        };
        window.addEventListener("keydown", onKeyDown, true);
        return () => window.removeEventListener("keydown", onKeyDown, true);
    }, [onCancelInteraction]);

    const handleArtboardPointerDown = (pageId) => (e) => {
        if (e.button !== 0 || panMode) return;
        const targetEl = e.target.closest?.(
            "[data-studio-navbar-link], [data-studio-navbar-child], [data-studio-child]"
        );
        if (!targetEl) return;

        let candidateNodeId = null;
        if (targetEl.hasAttribute("data-studio-navbar-link")) {
            candidateNodeId = `element:${pageId}:navbar:nav-links:${targetEl.getAttribute(
                "data-studio-navbar-link"
            )}`;
        } else if (targetEl.hasAttribute("data-studio-navbar-child")) {
            candidateNodeId = `element:${pageId}:navbar:${targetEl.getAttribute(
                "data-studio-navbar-child"
            )}`;
        } else if (targetEl.hasAttribute("data-studio-child")) {
            const contEl = targetEl.closest?.("[data-studio-container]");
            const secId = contEl?.getAttribute("data-studio-container");
            if (secId) {
                candidateNodeId = `element:${pageId}:${secId}:${targetEl.getAttribute(
                    "data-studio-child"
                )}`;
            }
        }
        if (!candidateNodeId) return;

        const nodeData = getStudioNodeData(studioConfig, candidateNodeId);
        if (!nodeData || nodeData.locked) return;
        const layout = resolveNodeLayoutForViewport(nodeData, viewport);
        if (resolveEffectivePosition(layout) === "static") return;

        const scale = Math.max(0.25, Number(zoom || 100) / 100);
        const elRect = targetEl.getBoundingClientRect();
        const parentEl =
            targetEl.parentElement?.closest?.(
                "[data-studio-container], #sec-navbar, [data-artboard-id]"
            ) || targetEl.parentElement;
        const parentRect = parentEl?.getBoundingClientRect();

        directDragRef.current = {
            pointerId: e.pointerId,
            nodeId: candidateNodeId,
            clientStartX: e.clientX,
            clientStartY: e.clientY,
            thresholdMet: false,
            scale,
            startXCoord:
                parseCssLengthPx(layout.left, null) ??
                (Number.isFinite(Number(layout.x)) ? Number(layout.x) : 0),
            startYCoord:
                parseCssLengthPx(layout.top, null) ??
                (Number.isFinite(Number(layout.y)) ? Number(layout.y) : 0),
            elementWidth: Math.round(elRect.width / scale),
            elementHeight: Math.round(elRect.height / scale),
            parentBox: parentRect
                ? {
                      width: Math.max(24, Math.round(parentRect.width / scale)),
                      height: Math.max(20, Math.round(parentRect.height / scale)),
                  }
                : null,
            constrainToParent: layout.constrainToParent !== false,
        };
    };

    const handleArtboardPointerMove = (e) => {
        const drag = directDragRef.current;
        if (!drag || drag.pointerId !== e.pointerId) return;
        const dist = Math.hypot(
            e.clientX - drag.clientStartX,
            e.clientY - drag.clientStartY
        );
        if (!drag.thresholdMet) {
            if (dist < 4) return;
            drag.thresholdMet = true;
            e.currentTarget.setPointerCapture?.(e.pointerId);
            if (selectedNodeId !== drag.nodeId) {
                onSelectNode?.(drag.nodeId);
            }
            onBeginInteraction?.();
        }

        const dx = (e.clientX - drag.clientStartX) / drag.scale;
        const dy = (e.clientY - drag.clientStartY) / drag.scale;
        const { x, y } = computeConstrainedDrag({
            startX: drag.startXCoord,
            startY: drag.startYCoord,
            deltaX: dx,
            deltaY: dy,
            elementWidth: drag.elementWidth,
            elementHeight: drag.elementHeight,
            parentBox: drag.parentBox,
            constrainToParent: drag.constrainToParent,
            snapToGrid,
        });
        handleRepositionElement({ x, y }, drag.nodeId);
    };

    const handleArtboardPointerUp = (e) => {
        const drag = directDragRef.current;
        if (!drag || drag.pointerId !== e.pointerId) return;
        const didMutate = drag.thresholdMet;
        directDragRef.current = null;
        try {
            e.currentTarget.releasePointerCapture?.(e.pointerId);
        } catch {
            // ignore
        }
        if (didMutate) {
            suppressNextClickRef.current = true;
            setTimeout(() => {
                suppressNextClickRef.current = false;
            }, 0);
            onCommitInteraction?.();
        }
    };

    const handleArtboardClickCapture = (e) => {
        if (suppressNextClickRef.current) {
            e.preventDefault();
            e.stopPropagation();
            suppressNextClickRef.current = false;
        }
    };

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
        targetContainerPath,
        payload,
        beforeElementId = null
    ) => {
        if (!payload || !targetContainerPath) return;
        const targetPid = pageId || activePage?.id;
        if (!targetPid) return;
        setDropHit(null);
        setDragOver(false);

        const targetRootSection = String(targetContainerPath).split(":")[0];
        if (payload.moveExistingChild || payload.moveExistingSectionElement) {
            onMoveElement?.({
                fromSectionId: payload.fromSectionId,
                fromContainerPath: payload.fromContainerPath || payload.fromSectionId,
                elementId: payload.elementId || null,
                toSectionId: targetRootSection,
                toContainerPath: targetContainerPath,
                beforeElementId,
            });
            return;
        }

        if (payload.category && payload.itemId) {
            const targetNodeId = targetContainerPath.includes(":")
                ? `element:${targetPid}:${targetContainerPath}`
                : `section:${targetPid}:${targetContainerPath}`;
            onDropInsert?.({
                category: payload.category,
                itemId: payload.itemId,
                targetNodeId,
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

            {breadcrumbTrail.length > 0 && (
                <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/90 px-3 py-1 text-[11px]">
                    <nav
                        aria-label="Selection hierarchy breadcrumb"
                        className="flex min-w-0 flex-wrap items-center gap-1"
                    >
                        {breadcrumbTrail.map((crumb, idx) => {
                            const isLast = idx === breadcrumbTrail.length - 1;
                            return (
                                <span
                                    key={crumb.nodeId}
                                    className="inline-flex items-center gap-1"
                                >
                                    {idx > 0 && (
                                        <ChevronRight size={11} className="text-slate-400" />
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => onSelectNode?.(crumb.nodeId)}
                                        className={`truncate rounded px-1.5 py-0.5 transition ${
                                            isLast
                                                ? "bg-orange-100/80 font-bold text-[#EA580C]"
                                                : "font-medium text-slate-600 hover:bg-white hover:text-slate-900"
                                        }`}
                                    >
                                        {crumb.label}
                                    </button>
                                </span>
                            );
                        })}
                    </nav>
                    {parentNodeId && (
                        <button
                            type="button"
                            onClick={() => onSelectNode?.(parentNodeId)}
                            title="Select Parent Element"
                            className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600 transition hover:border-orange-300 hover:text-[#EA580C]"
                        >
                            <ArrowUpLeft size={11} />
                            Select Parent
                        </button>
                    )}
                </div>
            )}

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
                            selectedNodeLayout={selectedNodeLayout}
                            selectedLabel={selectedOverlayLabel}
                            parentNodeId={parentNodeId}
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
                            onSelectParent={(pid) => onSelectNode?.(pid)}
                            onCopy={() => onCopySelected?.()}
                            onDuplicate={() => onDuplicateSelected?.()}
                            onSaveToLibrary={() => onSaveSectionToLibrary?.(activeSectionId)}
                            onBeginInteraction={onBeginInteraction}
                            onReposition={handleRepositionElement}
                            onCommitInteraction={onCommitInteraction}
                            onCancelInteraction={onCancelInteraction}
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
                                    onPointerDown={handleArtboardPointerDown(page.id)}
                                    onPointerMove={handleArtboardPointerMove}
                                    onPointerUp={handleArtboardPointerUp}
                                    onPointerCancel={handleArtboardPointerUp}
                                    onClickCapture={handleArtboardClickCapture}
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
                                            onSelectChildElement={(secOrContPath, child) => {
                                                if (!secOrContPath || !child?.id) return;
                                                if (secOrContPath === "navbar" && child.__parentGroupId) {
                                                    onSelectNode?.(
                                                        `element:${page.id}:navbar:${child.__parentGroupId}:${child.id}`
                                                    );
                                                    return;
                                                }
                                                onSelectNode?.(
                                                    `element:${page.id}:${secOrContPath}:${child.id}`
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
