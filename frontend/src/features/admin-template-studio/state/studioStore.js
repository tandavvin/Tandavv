// src/features/admin-template-studio/state/studioStore.js
//
// Central workspace state hook for Admin Template Studio.
// Decoupled from Merchant Editor state/UI.

import { useCallback, useMemo, useState } from "react";
import { useStudioHistory } from "./historyStore";
import { useStudioSelection } from "./selectionStore";
import {
    buildNavigatorTree,
    deleteStudioNode,
    getPageById,
    insertStudioItem,
    moveStudioElement,
    moveStudioSection,
    mutateContainerChild,
    normalizeStudioConfig,
    renameStudioNode,
    reorderStudioSectionDrop,
    serializeStudioConfig,
    toggleLockStudioNode,
    updateStudioNode,
} from "../utils/treeUtils";
import { buildExplorerTree } from "../navigator/navigatorUtils";
import { validateStudioTemplate } from "../utils/schemaValidator";
import { saveStudioTemplateDraft } from "../services/studioService";
import { publishStudioTemplate } from "../services/templatePublishService";
import { extractCopyPayload } from "../clipboard/copyNode";
import { duplicateStudioNode } from "../clipboard/duplicateNode";
import { pasteStudioPayload } from "../clipboard/pasteNode";
import { readClipboard, writeClipboard } from "../clipboard/clipboardService";
import {
    deleteLibrarySection,
    duplicateLibrarySection,
    listSavedSections,
    renameLibrarySection,
    saveSectionToLibrary,
} from "../section-library/sectionLibraryService";
import {
    createPageInStudio,
    deletePageInStudio,
    duplicatePageInStudio,
    renamePageInStudio,
    reorderPageByDrop,
    reorderPageInStudio,
    setHomepageInStudio,
    togglePageNavVisibilityInStudio,
    updatePageSeoInStudio,
    updatePageSlugInStudio,
} from "../page-manager/pageManagerService";

export function useAdminStudioStore(initialTemplate = null) {
    const [templateMeta, setTemplateMeta] = useState(() => ({
        _id: initialTemplate?._id || "",
        name: initialTemplate?.name || "Untitled Template",
        slug: initialTemplate?.slug || "",
        category: initialTemplate?.category || "Corporate",
        description: initialTemplate?.description || "",
        thumbnail: initialTemplate?.thumbnail || "",
        price: Number(initialTemplate?.price || 0),
        isFree: initialTemplate?.isFree !== false,
        isPublished: Boolean(initialTemplate?.isPublished),
        isActive: initialTemplate?.isActive !== false,
        version: initialTemplate?.version || "1.0.0",
    }));

    const initialNormalized = useMemo(
        () => normalizeStudioConfig(initialTemplate?.templateConfig, initialTemplate?.name),
        [initialTemplate]
    );

    const {
        state: studioConfig,
        set: setStudioConfig,
        beginTransaction,
        preview: previewStudioConfig,
        commitTransaction,
        cancelTransaction,
        undo,
        redo,
        reset: resetHistory,
        canUndo,
        canRedo,
    } = useStudioHistory(initialNormalized);

    const selection = useStudioSelection(initialNormalized.pages[0]?.id || "home");
    const {
        selectedPageId,
        selectedNodeId,
        selectedNodeIds,
        setSelectedPageId,
        setSelectedNodeId,
        setSelectedNodeIds,
        selectNode,
        selectManyNodes,
    } = selection;
    const [viewport, setViewport] = useState("desktop"); // desktop | tablet | mobile
    const [zoom, setZoom] = useState(100);
    const [panX, setPanX] = useState(24);
    const [panY, setPanY] = useState(24);
    const [panMode, setPanMode] = useState(false);
    const [artboardView, setArtboardView] = useState("single"); // single | all
    const [showRulers, setShowRulers] = useState(false);
    const [showGrid, setShowGrid] = useState(false);
    const [snapToGrid, setSnapToGrid] = useState(true);
    const [sidebarTheme, setSidebarThemeState] = useState(() => {
        try {
            if (typeof window !== "undefined" && window.localStorage) {
                return window.localStorage.getItem("tandav_studio_sidebar_theme_v1") || "light";
            }
        } catch {
            // ignore
        }
        return "light";
    });
    const setSidebarTheme = useCallback((nextTheme) => {
        setSidebarThemeState((prev) => {
            const val = typeof nextTheme === "function" ? nextTheme(prev) : nextTheme;
            try {
                if (typeof window !== "undefined" && window.localStorage) {
                    window.localStorage.setItem("tandav_studio_sidebar_theme_v1", val);
                }
            } catch {
                // ignore
            }
            return val;
        });
    }, []);
    const [explorerSortMode, setExplorerSortMode] = useState("order"); // order | alpha
    const [isFullscreenPreview, setIsFullscreenPreview] = useState(false);
    const [isMultiPageOverviewOpen, setIsMultiPageOverviewOpen] = useState(false);
    const [clipboard, setClipboard] = useState(() => readClipboard());
    const [savedSections, setSavedSections] = useState(() => listSavedSections());
    const [saving, setSaving] = useState(false);
    const [publishing, setPublishing] = useState(false);
    const [dirty, setDirty] = useState(false);
    const [statusMessage, setStatusMessage] = useState("");
    const [errorMessage, setErrorMessage] = useState("");

    const loadTemplate = useCallback(
        (doc) => {
            if (!doc) return;
            const norm = normalizeStudioConfig(doc.templateConfig, doc.name);
            setTemplateMeta({
                _id: doc._id || "",
                name: doc.name || "Untitled Template",
                slug: doc.slug || "",
                category: doc.category || "Corporate",
                description: doc.description || "",
                thumbnail: doc.thumbnail || "",
                price: Number(doc.price || 0),
                isFree: doc.isFree !== false,
                isPublished: Boolean(doc.isPublished),
                isActive: doc.isActive !== false,
                version: doc.version || "1.0.0",
            });
            resetHistory(norm);
            const homeId = norm.pages[0]?.id || "home";
            setSelectedPageId(homeId);
            setSelectedNodeId(`page:${homeId}`);
            setSelectedNodeIds([`page:${homeId}`]);
            setDirty(false);
            setErrorMessage("");
        },
        [resetHistory, setSelectedNodeId, setSelectedNodeIds, setSelectedPageId]
    );

    const navigatorTree = useMemo(
        () => buildNavigatorTree(studioConfig, templateMeta.name, selection.selectedPageId),
        [studioConfig, templateMeta.name, selection.selectedPageId]
    );

    const explorerTree = useMemo(
        () => buildExplorerTree(studioConfig, templateMeta.name, explorerSortMode),
        [explorerSortMode, studioConfig, templateMeta.name]
    );

    const activePage = useMemo(
        () => getPageById(studioConfig, selection.selectedPageId),
        [studioConfig, selection.selectedPageId]
    );

    const mutateConfig = useCallback(
        (updater) => {
            setStudioConfig((prev) => {
                const next = typeof updater === "function" ? updater(prev) : updater;
                return next || prev;
            });
            setDirty(true);
            setStatusMessage("");
        },
        [setStudioConfig]
    );

    const insertItem = useCallback(
        ({ category, itemId, targetNodeId = null, anchorSectionId = null, position = "after" }) => {
            let nextSelected = null;
            mutateConfig((prev) => {
                const { nextConfig, selectedNodeId: nextNodeId } = insertStudioItem(prev, {
                    category,
                    itemId,
                    pageId: selectedPageId,
                    targetNodeId: targetNodeId || selectedNodeId,
                    anchorSectionId,
                    position,
                });
                nextSelected = nextNodeId;
                return nextConfig;
            });
            if (nextSelected) {
                selectNode(nextSelected);
            }
        },
        [mutateConfig, selectNode, selectedNodeId, selectedPageId]
    );

    const moveElement = useCallback(
        ({
            fromSectionId,
            fromContainerPath = null,
            elementId = null,
            toSectionId,
            toContainerPath = null,
            beforeElementId = null,
        }) => {
            let nextSelected = null;
            mutateConfig((prev) => {
                const { nextConfig, selectedNodeId: nextNodeId } = moveStudioElement(prev, {
                    pageId: selectedPageId,
                    fromSectionId,
                    fromContainerPath,
                    elementId,
                    toSectionId,
                    toContainerPath,
                    beforeElementId,
                });
                nextSelected = nextNodeId;
                return nextConfig;
            });
            if (nextSelected) {
                selectNode(nextSelected);
            }
        },
        [mutateConfig, selectNode, selectedPageId]
    );

    const mutateChildElement = useCallback(
        (containerPathOrSectionId, elementId, action) => {
            let nextSelected = null;
            mutateConfig((prev) => {
                const { nextConfig, selectedNodeId: nextNodeId } = mutateContainerChild(prev, {
                    pageId: selectedPageId,
                    sectionId: String(containerPathOrSectionId || "").split(":")[0],
                    containerPath: containerPathOrSectionId,
                    elementId,
                    action,
                });
                nextSelected = nextNodeId;
                return nextConfig;
            });
            if (nextSelected) {
                selectNode(nextSelected);
            }
        },
        [mutateConfig, selectNode, selectedPageId]
    );

    const updateSelectedNode = useCallback(
        (nodeId, patchFn) => {
            mutateConfig((prev) => updateStudioNode(prev, nodeId, patchFn));
        },
        [mutateConfig]
    );

    const previewSelectedNode = useCallback(
        (nodeId, patchFn) => {
            previewStudioConfig((prev) => updateStudioNode(prev, nodeId, patchFn));
        },
        [previewStudioConfig]
    );

    const commitNodeInteraction = useCallback(() => {
        commitTransaction();
        setDirty(true);
        setStatusMessage("");
    }, [commitTransaction]);

    const cancelNodeInteraction = useCallback(() => {
        cancelTransaction();
    }, [cancelTransaction]);

    const deleteNode = useCallback(
        (nodeId) => {
            let nextSelected = null;
            mutateConfig((prev) => {
                const { nextConfig, fallbackNodeId } = deleteStudioNode(prev, nodeId);
                nextSelected = fallbackNodeId;
                return nextConfig;
            });
            if (nextSelected) {
                selectNode(nextSelected);
            }
        },
        [mutateConfig, selectNode]
    );

    const moveSection = useCallback(
        (pageId, sectionId, direction) => {
            mutateConfig((prev) => moveStudioSection(prev, pageId, sectionId, direction));
        },
        [mutateConfig]
    );

    const moveSectionByDrop = useCallback(
        (pageId, fromSectionId, toSectionId, position = "after") => {
            mutateConfig((prev) =>
                reorderStudioSectionDrop(prev, pageId, fromSectionId, toSectionId, position)
            );
        },
        [mutateConfig]
    );

    const renameNode = useCallback(
        (nodeId, nextLabel) => {
            mutateConfig((prev) => renameStudioNode(prev, nodeId, nextLabel));
        },
        [mutateConfig]
    );

    const toggleNodeLock = useCallback(
        (nodeId) => {
            mutateConfig((prev) => toggleLockStudioNode(prev, nodeId));
        },
        [mutateConfig]
    );

    const addPage = useCallback(
        ({ name, slug }) => {
            let result = { nextConfig: studioConfig, createdPage: null, error: "" };
            mutateConfig((prev) => {
                result = createPageInStudio(prev, { name, slug });
                if (result.error) setErrorMessage(result.error);
                return result.nextConfig;
            });
            if (result.createdPage) {
                setErrorMessage("");
                selectNode(`page:${result.createdPage.id}`);
            }
            return Boolean(result.createdPage);
        },
        [mutateConfig, selectNode, studioConfig]
    );

    const renamePage = useCallback(
        (pageId, newName) => {
            mutateConfig((prev) => renamePageInStudio(prev, pageId, newName));
        },
        [mutateConfig]
    );

    const updatePageSlug = useCallback(
        (pageId, rawSlug) => {
            let errMsg = "";
            mutateConfig((prev) => {
                const res = updatePageSlugInStudio(prev, pageId, rawSlug);
                errMsg = res.error || "";
                return res.nextConfig;
            });
            if (errMsg) setErrorMessage(errMsg);
            return !errMsg;
        },
        [mutateConfig]
    );

    const duplicatePage = useCallback(
        (pageId) => {
            let duplicated = null;
            mutateConfig((prev) => {
                const res = duplicatePageInStudio(prev, pageId);
                duplicated = res.duplicatedPage;
                return res.nextConfig;
            });
            if (duplicated) {
                selectNode(`page:${duplicated.id}`);
                setStatusMessage(`Duplicated "${duplicated.name}"`);
            }
            return duplicated;
        },
        [mutateConfig, selectNode]
    );

    const deletePage = useCallback(
        (pageId) => {
            let fallbackId = "home";
            mutateConfig((prev) => {
                const res = deletePageInStudio(prev, pageId);
                fallbackId = res.fallbackPageId;
                return res.nextConfig;
            });
            selectNode(`page:${fallbackId}`);
        },
        [mutateConfig, selectNode]
    );

    const setHomepage = useCallback(
        (pageId) => {
            mutateConfig((prev) => setHomepageInStudio(prev, pageId));
            selectNode(`page:${pageId}`);
            setStatusMessage("Homepage updated");
        },
        [mutateConfig, selectNode]
    );

    const reorderPage = useCallback(
        (pageId, direction) => {
            mutateConfig((prev) => reorderPageInStudio(prev, pageId, direction));
        },
        [mutateConfig]
    );

    const reorderPageDrop = useCallback(
        (fromPageId, toPageId, position = "after") => {
            mutateConfig((prev) => reorderPageByDrop(prev, fromPageId, toPageId, position));
        },
        [mutateConfig]
    );

    const togglePageNav = useCallback(
        (pageId) => {
            mutateConfig((prev) => togglePageNavVisibilityInStudio(prev, pageId));
        },
        [mutateConfig]
    );

    const updatePageSeo = useCallback(
        (pageId, seoPatch) => {
            mutateConfig((prev) => updatePageSeoInStudio(prev, pageId, seoPatch));
        },
        [mutateConfig]
    );

    const copySelected = useCallback(
        (overrideNodeId = null) => {
            const targetId = overrideNodeId || selectedNodeId;
            const payload = extractCopyPayload(
                studioConfig,
                targetId,
                overrideNodeId ? [overrideNodeId] : selectedNodeIds
            );
            if (!payload) return null;
            writeClipboard(payload);
            setClipboard(payload);
            setStatusMessage(
                payload.kind === "sections"
                    ? `Copied ${payload.sections.length} sections`
                    : `Copied ${payload.kind}`
            );
            return payload;
        },
        [selectedNodeId, selectedNodeIds, studioConfig]
    );

    const pasteClipboard = useCallback(
        (customPayload = null) => {
            const payload = customPayload || clipboard || readClipboard();
            if (!payload) return false;
            let nextSelected = null;
            mutateConfig((prev) => {
                const res = pasteStudioPayload(prev, payload, {
                    targetPageId: selectedPageId,
                    targetNodeId: selectedNodeId,
                });
                nextSelected = res.selectedNodeId;
                return res.nextConfig;
            });
            if (nextSelected) selectNode(nextSelected);
            setStatusMessage("Pasted with fresh IDs");
            return true;
        },
        [clipboard, mutateConfig, selectNode, selectedNodeId, selectedPageId]
    );

    const duplicateSelected = useCallback(
        (overrideNodeId = null) => {
            const targetId = overrideNodeId || selectedNodeId;
            if (!overrideNodeId && selectedNodeIds.length > 1) {
                const snap = extractCopyPayload(studioConfig, targetId, selectedNodeIds);
                if (snap) return pasteClipboard(snap);
            }
            let nextSelected = null;
            mutateConfig((prev) => {
                const res = duplicateStudioNode(prev, targetId);
                nextSelected = res.selectedNodeId;
                return res.nextConfig;
            });
            if (nextSelected && nextSelected !== targetId) {
                selectNode(nextSelected);
                setStatusMessage("Duplicated");
                return true;
            }
            return false;
        },
        [mutateConfig, pasteClipboard, selectNode, selectedNodeId, selectedNodeIds, studioConfig]
    );

    const cutSelected = useCallback(
        (overrideNodeId = null) => {
            const targetId = overrideNodeId || selectedNodeId;
            const copied = copySelected(targetId);
            if (!copied) return false;
            if (!overrideNodeId && selectedNodeIds.length > 1) {
                mutateConfig((prev) => {
                    let next = prev;
                    for (const nid of selectedNodeIds) {
                        next = deleteStudioNode(next, nid).nextConfig;
                    }
                    return next;
                });
                selectNode(`page:${selectedPageId}`);
            } else {
                deleteNode(targetId);
            }
            setStatusMessage("Cut to clipboard");
            return true;
        },
        [copySelected, deleteNode, mutateConfig, selectNode, selectedNodeId, selectedNodeIds, selectedPageId]
    );

    const deleteSelectedNodes = useCallback(() => {
        if (selectedNodeIds.length > 1) {
            mutateConfig((prev) => {
                let next = prev;
                for (const nid of selectedNodeIds) {
                    next = deleteStudioNode(next, nid).nextConfig;
                }
                return next;
            });
            selectNode(`page:${selectedPageId}`);
            return;
        }
        deleteNode(selectedNodeId);
    }, [deleteNode, mutateConfig, selectNode, selectedNodeId, selectedNodeIds, selectedPageId]);

    const selectAllOnPage = useCallback(() => {
        const page = getPageById(studioConfig, selectedPageId);
        if (!page) return;
        const ids = (page.sections || [])
            .filter((s) => s.id !== "navbar" && s.id !== "footer")
            .map((s) => `section:${page.id}:${s.id}`);
        if (ids.length > 0) {
            selectManyNodes(ids);
            setStatusMessage(`Selected ${ids.length} sections`);
        }
    }, [selectManyNodes, selectedPageId, studioConfig]);

    const saveSelectedToLibrary = useCallback(
        (sectionId, customName = "", category = "Reusable") => {
            const entry = saveSectionToLibrary({
                studioConfig,
                pageId: selectedPageId,
                sectionId,
                name: customName,
                category,
            });
            if (entry) {
                setSavedSections(listSavedSections());
                setStatusMessage(`Saved "${entry.name}" to Section Library`);
            }
            return entry;
        },
        [selectedPageId, studioConfig]
    );

    const insertSavedSection = useCallback(
        (entry) => {
            if (!entry?.payload) return false;
            return pasteClipboard(entry.payload);
        },
        [pasteClipboard]
    );

    const removeSavedSection = useCallback((entryId) => {
        const nextList = deleteLibrarySection(entryId);
        setSavedSections([...nextList]);
    }, []);

    const renameSavedSection = useCallback((entryId, nextName) => {
        const nextList = renameLibrarySection(entryId, nextName);
        setSavedSections([...nextList]);
    }, []);

    const duplicateSavedSection = useCallback((entryId) => {
        const nextList = duplicateLibrarySection(entryId);
        setSavedSections([...nextList]);
    }, []);

    const saveDraft = useCallback(async () => {
        if (!templateMeta._id) return false;
        const validation = validateStudioTemplate({
            name: templateMeta.name,
            category: templateMeta.category,
            studioConfig,
        });
        if (!validation.valid) {
            setErrorMessage(validation.errors[0] || "Invalid template configuration.");
            return false;
        }

        try {
            setSaving(true);
            setErrorMessage("");
            const payload = {
                name: templateMeta.name,
                category: templateMeta.category,
                description: templateMeta.description,
                thumbnail: templateMeta.thumbnail,
                version: templateMeta.version,
                templateConfig: serializeStudioConfig(studioConfig),
            };
            const updated = await saveStudioTemplateDraft(templateMeta._id, payload);
            if (updated?.version) {
                setTemplateMeta((prev) => ({ ...prev, version: updated.version }));
            }
            setDirty(false);
            setStatusMessage("Draft saved");
            return true;
        } catch (err) {
            setErrorMessage(err.message || "Failed to save template.");
            return false;
        } finally {
            setSaving(false);
        }
    }, [studioConfig, templateMeta]);

    const togglePublish = useCallback(
        async (nextPublished) => {
            if (!templateMeta._id) return false;
            try {
                setPublishing(true);
                setErrorMessage("");
                if (dirty) {
                    const savedOk = await saveDraft();
                    if (!savedOk) return false;
                }
                const updated = await publishStudioTemplate(templateMeta._id, {
                    isPublished: nextPublished,
                    isActive: true,
                });
                setTemplateMeta((prev) => ({
                    ...prev,
                    isPublished: Boolean(updated?.isPublished ?? nextPublished),
                }));
                setStatusMessage(
                    nextPublished ? "Template published to marketplace" : "Template unpublished"
                );
                return true;
            } catch (err) {
                setErrorMessage(err.message || "Failed to update publish status.");
                return false;
            } finally {
                setPublishing(false);
            }
        },
        [dirty, saveDraft, templateMeta._id]
    );

    return {
        templateMeta,
        setTemplateMeta,
        studioConfig,
        navigatorTree,
        explorerTree,
        explorerSortMode,
        setExplorerSortMode,
        sidebarTheme,
        setSidebarTheme,
        activePage,
        viewport,
        setViewport,
        zoom,
        setZoom,
        panX,
        setPanX,
        panY,
        setPanY,
        panMode,
        setPanMode,
        artboardView,
        setArtboardView,
        showRulers,
        setShowRulers,
        showGrid,
        setShowGrid,
        snapToGrid,
        setSnapToGrid,
        isFullscreenPreview,
        setIsFullscreenPreview,
        isMultiPageOverviewOpen,
        setIsMultiPageOverviewOpen,
        clipboard,
        savedSections,
        saving,
        publishing,
        dirty,
        statusMessage,
        errorMessage,
        setErrorMessage,
        canUndo,
        canRedo,
        undo,
        redo,
        loadTemplate,
        mutateConfig,
        insertItem,
        moveElement,
        mutateChildElement,
        updateSelectedNode,
        beginNodeInteraction: beginTransaction,
        previewSelectedNode,
        commitNodeInteraction,
        cancelNodeInteraction,
        deleteNode,
        deleteSelectedNodes,
        moveSection,
        moveSectionByDrop,
        renameNode,
        toggleNodeLock,
        addPage,
        renamePage,
        updatePageSlug,
        duplicatePage,
        deletePage,
        setHomepage,
        reorderPage,
        reorderPageDrop,
        togglePageNav,
        updatePageSeo,
        copySelected,
        cutSelected,
        pasteClipboard,
        duplicateSelected,
        selectAllOnPage,
        saveSelectedToLibrary,
        insertSavedSection,
        removeSavedSection,
        renameSavedSection,
        duplicateSavedSection,
        saveDraft,
        togglePublish,
        ...selection,
    };
}
