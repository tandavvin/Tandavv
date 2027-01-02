// src/features/admin-template-studio/state/studioStore.js
//
// Central workspace state hook for Admin Template Studio.
// Decoupled from Merchant Editor state/UI.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useStudioHistory } from "./historyStore";
import { useStudioSelection } from "./selectionStore";
import { StudioSaveCoordinator } from "./studioSaveController";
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
import {
    archiveStudioTemplate,
    duplicateStudioTemplate,
    getTemplateAuditLogs,
    restoreArchivedStudioTemplate,
    saveStudioTemplateDraft,
} from "../services/studioService";
import {
    createTemplateVersion,
    listTemplateVersions,
    publishStudioTemplate,
    restoreTemplateVersion,
    unpublishStudioTemplate,
} from "../services/templatePublishService";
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
        status:
            initialTemplate?.status ||
            (initialTemplate?.isActive === false
                ? "archived"
                : initialTemplate?.isPublished
                  ? "published"
                  : "draft"),
        draftRevision: Number(initialTemplate?.draftRevision || 1),
        publishedRevision: initialTemplate?.publishedRevision ?? null,
        publishedAt: initialTemplate?.publishedAt || null,
        updatedAt: initialTemplate?.updatedAt || null,
        version: initialTemplate?.version || "1.0.0",
    }));

    const initialNormalized = useMemo(
        () =>
            normalizeStudioConfig(
                initialTemplate?.draftConfig || initialTemplate?.templateConfig,
                initialTemplate?.name
            ),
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
    const [saveState, setSaveState] = useState("saved"); // saved | unsaved | saving | failed
    const [publishing, setPublishing] = useState(false);
    const [dirty, setDirty] = useState(false);
    const [statusMessage, setStatusMessage] = useState("");
    const [errorMessage, setErrorMessage] = useState("");
    const [validationReport, setValidationReport] = useState(null);
    const [versions, setVersions] = useState([]);
    const [versionsLoading, setVersionsLoading] = useState(false);
    const [auditLogs, setAuditLogs] = useState([]);
    const [auditLoading, setAuditLoading] = useState(false);
    const [isValidationOpen, setIsValidationOpen] = useState(false);
    const [isVersionsOpen, setIsVersionsOpen] = useState(false);
    const [isPublishDialogOpen, setIsPublishDialogOpen] = useState(false);
    const [isAuditOpen, setIsAuditOpen] = useState(false);
    const [isPreviewOpen, setIsPreviewOpen] = useState(false);

    const saveCoordRef = useRef(
        new StudioSaveCoordinator({
            draftRevision: Number(initialTemplate?.draftRevision || 1),
            debounceMs: 2200,
        })
    );
    const latestStateRef = useRef({ studioConfig: initialNormalized, templateMeta });
    const autosaveFnRef = useRef(null);

    useEffect(() => {
        latestStateRef.current = { studioConfig, templateMeta };
    }, [studioConfig, templateMeta]);

    useEffect(() => {
        const coord = saveCoordRef.current;
        return () => coord.clearTimer();
    }, []);

    const loadTemplate = useCallback(
        (doc) => {
            if (!doc) return;
            const norm = normalizeStudioConfig(
                doc.draftConfig || doc.templateConfig,
                doc.name
            );
            const resolvedStatus =
                doc.status ||
                (doc.isActive === false
                    ? "archived"
                    : doc.isPublished
                      ? "published"
                      : "draft");
            const rev = Number(doc.draftRevision || 1);
            saveCoordRef.current.markSaved(rev);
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
                status: resolvedStatus,
                draftRevision: rev,
                publishedRevision: doc.publishedRevision ?? null,
                publishedAt: doc.publishedAt || null,
                updatedAt: doc.updatedAt || null,
                version: doc.version || "1.0.0",
            });
            resetHistory(norm);
            const homeId = norm.pages[0]?.id || "home";
            setSelectedPageId(homeId);
            setSelectedNodeId(`page:${homeId}`);
            setSelectedNodeIds([`page:${homeId}`]);
            setDirty(false);
            setSaveState("saved");
            setErrorMessage("");
            setValidationReport(null);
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
            setSaveState("unsaved");
            setStatusMessage("");
            saveCoordRef.current.markEdited(() => {
                autosaveFnRef.current?.();
            });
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

    const runValidation = useCallback(
        ({ openPanel = false } = {}) => {
            const report = validateStudioTemplate({
                name: templateMeta.name,
                category: templateMeta.category,
                description: templateMeta.description,
                thumbnail: templateMeta.thumbnail,
                studioConfig,
            });
            setValidationReport(report);
            if (openPanel) {
                setIsValidationOpen(true);
            }
            return report;
        },
        [studioConfig, templateMeta.category, templateMeta.description, templateMeta.name, templateMeta.thumbnail]
    );

    const executeDraftSave = useCallback(
        async ({ isAutosave = false, createSnapshot = false, summary = "" } = {}) => {
            const snapMeta = latestStateRef.current.templateMeta;
            const snapConfig = latestStateRef.current.studioConfig;
            if (!snapMeta._id) return false;
            if (snapMeta.status === "archived") {
                if (!isAutosave) {
                    setErrorMessage("Archived templates cannot be edited. Restore from archive first.");
                }
                return false;
            }

            const validation = validateStudioTemplate({
                name: snapMeta.name,
                category: snapMeta.category,
                description: snapMeta.description,
                thumbnail: snapMeta.thumbnail,
                studioConfig: snapConfig,
            });
            setValidationReport(validation);
            if (!validation.valid) {
                if (!isAutosave) {
                    setSaveState("failed");
                    setErrorMessage(validation.errors[0] || "Invalid template configuration.");
                    setIsValidationOpen(true);
                }
                return false;
            }

            setSaving(true);
            setSaveState("saving");
            if (!isAutosave) setErrorMessage("");

            const result = await saveCoordRef.current.executeSave({
                isAutosave,
                createSnapshot,
                summary,
                getPayload: () => {
                    const cur = latestStateRef.current;
                    return {
                        name: cur.templateMeta.name,
                        category: cur.templateMeta.category,
                        description: cur.templateMeta.description,
                        thumbnail: cur.templateMeta.thumbnail,
                        version: cur.templateMeta.version,
                        draftConfig: serializeStudioConfig(cur.studioConfig),
                    };
                },
                saveFn: (payload) => saveStudioTemplateDraft(snapMeta._id, payload),
            });

            setSaving(false);

            if (!result.ok) {
                setSaveState("failed");
                setDirty(true);
                setErrorMessage(result.error || "Failed to save template.");
                return false;
            }

            const updated = result.updated;
            if (updated) {
                setTemplateMeta((prev) => ({
                    ...prev,
                    version: updated.version || prev.version,
                    status: updated.status || prev.status,
                    draftRevision: Number(updated.draftRevision || result.draftRevision || prev.draftRevision),
                    updatedAt: updated.updatedAt || prev.updatedAt,
                }));
            }

            setDirty(Boolean(result.dirty));
            setSaveState(result.dirty ? "unsaved" : "saved");
            setStatusMessage(
                createSnapshot
                    ? "Version checkpoint saved"
                    : isAutosave
                      ? "Autosaved"
                      : "Draft saved"
            );
            return true;
        },
        []
    );

    useEffect(() => {
        autosaveFnRef.current = () => {
            executeDraftSave({ isAutosave: true });
        };
    }, [executeDraftSave]);

    const saveDraft = useCallback(
        (opts = {}) => executeDraftSave({ isAutosave: false, ...opts }),
        [executeDraftSave]
    );

    const fetchVersions = useCallback(async () => {
        if (!templateMeta._id) return [];
        try {
            setVersionsLoading(true);
            const res = await listTemplateVersions(templateMeta._id);
            const list = Array.isArray(res?.revisions) ? res.revisions : [];
            setVersions(list);
            return list;
        } catch (err) {
            setErrorMessage(err.message || "Failed to load version history.");
            return [];
        } finally {
            setVersionsLoading(false);
        }
    }, [templateMeta._id]);

    const createVersionCheckpoint = useCallback(
        async (summary = "", versionLabel = "") => {
            if (!templateMeta._id) return null;
            if (dirty) {
                const ok = await saveDraft();
                if (!ok) return null;
            }
            try {
                setSaving(true);
                const rev = await createTemplateVersion(templateMeta._id, {
                    summary,
                    versionLabel,
                });
                await fetchVersions();
                setStatusMessage(`Saved snapshot Rev #${rev?.revisionNumber || ""}`);
                return rev;
            } catch (err) {
                setErrorMessage(err.message || "Failed to create version snapshot.");
                return null;
            } finally {
                setSaving(false);
            }
        },
        [dirty, fetchVersions, saveDraft, templateMeta._id]
    );

    const restoreVersion = useCallback(
        async (revisionNumber) => {
            if (!templateMeta._id) return false;
            try {
                setSaving(true);
                setErrorMessage("");
                const res = await restoreTemplateVersion(templateMeta._id, revisionNumber);
                const updatedTpl = res?.template;
                if (updatedTpl) {
                    const norm = normalizeStudioConfig(
                        updatedTpl.draftConfig || updatedTpl.templateConfig,
                        updatedTpl.name
                    );
                    const nextRev = Number(updatedTpl.draftRevision || 1);
                    saveCoordRef.current.markSaved(nextRev);
                    resetHistory(norm);
                    setTemplateMeta((prev) => ({
                        ...prev,
                        draftRevision: nextRev,
                        status: updatedTpl.status || prev.status,
                    }));
                    setDirty(false);
                    setSaveState("saved");
                }
                await fetchVersions();
                setStatusMessage(`Restored Rev #${revisionNumber} as a new draft`);
                return true;
            } catch (err) {
                setErrorMessage(err.message || "Failed to restore revision.");
                return false;
            } finally {
                setSaving(false);
            }
        },
        [fetchVersions, resetHistory, templateMeta._id]
    );

    const fetchAuditLogs = useCallback(async () => {
        if (!templateMeta._id) return [];
        try {
            setAuditLoading(true);
            const res = await getTemplateAuditLogs(templateMeta._id);
            const logs = Array.isArray(res?.logs) ? res.logs : [];
            setAuditLogs(logs);
            return logs;
        } catch (err) {
            setErrorMessage(err.message || "Failed to load audit logs.");
            return [];
        } finally {
            setAuditLoading(false);
        }
    }, [templateMeta._id]);

    const publishTemplateNow = useCallback(
        async ({ versionLabel = "", summary = "" } = {}) => {
            if (!templateMeta._id) return false;
            const validation = runValidation();
            if (!validation.valid) {
                setIsValidationOpen(true);
                setErrorMessage(validation.errors[0] || "Fix blocking validation errors before publishing.");
                return false;
            }

            try {
                setPublishing(true);
                setErrorMessage("");
                if (dirty) {
                    const savedOk = await saveDraft();
                    if (!savedOk) return false;
                }
                const expectedRev = saveCoordRef.current.draftRevision;
                const res = await publishStudioTemplate(templateMeta._id, {
                    expectedRevision: expectedRev,
                    versionLabel: versionLabel || templateMeta.version,
                    summary,
                });
                const updated = res?.data;
                const nextRev = Number(updated?.draftRevision || expectedRev + 1);
                saveCoordRef.current.markSaved(nextRev);
                setTemplateMeta((prev) => ({
                    ...prev,
                    status: "published",
                    isPublished: true,
                    isActive: true,
                    draftRevision: nextRev,
                    publishedRevision: updated?.publishedRevision ?? prev.publishedRevision,
                    publishedAt: updated?.publishedAt || new Date().toISOString(),
                    version: updated?.version || prev.version,
                }));
                setStatusMessage(`Published Rev #${updated?.publishedRevision || nextRev}`);
                setIsPublishDialogOpen(false);
                return true;
            } catch (err) {
                setErrorMessage(err.message || "Failed to publish template.");
                return false;
            } finally {
                setPublishing(false);
            }
        },
        [dirty, runValidation, saveDraft, templateMeta._id, templateMeta.version]
    );

    const unpublishTemplateNow = useCallback(async () => {
        if (!templateMeta._id) return false;
        try {
            setPublishing(true);
            setErrorMessage("");
            const updated = await unpublishStudioTemplate(templateMeta._id);
            setTemplateMeta((prev) => ({
                ...prev,
                status: updated?.status || "unpublished",
                isPublished: false,
            }));
            setStatusMessage("Template unpublished (historical versions preserved)");
            return true;
        } catch (err) {
            setErrorMessage(err.message || "Failed to unpublish template.");
            return false;
        } finally {
            setPublishing(false);
        }
    }, [templateMeta._id]);

    const archiveCurrentTemplate = useCallback(async () => {
        if (!templateMeta._id) return false;
        try {
            setPublishing(true);
            const updated = await archiveStudioTemplate(templateMeta._id);
            setTemplateMeta((prev) => ({
                ...prev,
                status: "archived",
                isPublished: false,
                isActive: false,
            }));
            setStatusMessage("Template archived");
            return updated;
        } catch (err) {
            setErrorMessage(err.message || "Failed to archive template.");
            return false;
        } finally {
            setPublishing(false);
        }
    }, [templateMeta._id]);

    const restoreArchiveCurrentTemplate = useCallback(async () => {
        if (!templateMeta._id) return false;
        try {
            setPublishing(true);
            const updated = await restoreArchivedStudioTemplate(templateMeta._id);
            setTemplateMeta((prev) => ({
                ...prev,
                status: "draft",
                isPublished: false,
                isActive: true,
            }));
            setStatusMessage("Template restored from archive");
            return updated;
        } catch (err) {
            setErrorMessage(err.message || "Failed to restore archived template.");
            return false;
        } finally {
            setPublishing(false);
        }
    }, [templateMeta._id]);

    const duplicateCurrentTemplate = useCallback(
        async (customName = "") => {
            if (!templateMeta._id) return null;
            try {
                setPublishing(true);
                const dup = await duplicateStudioTemplate(templateMeta._id, {
                    name: customName || `${templateMeta.name} Copy`,
                });
                setStatusMessage(`Duplicated as "${dup?.name || "Copy"}"`);
                return dup;
            } catch (err) {
                setErrorMessage(err.message || "Failed to duplicate template.");
                return null;
            } finally {
                setPublishing(false);
            }
        },
        [templateMeta._id, templateMeta.name]
    );

    const togglePublish = useCallback(
        async (nextPublished) => {
            if (nextPublished) {
                const validation = runValidation();
                setValidationReport(validation);
                setIsPublishDialogOpen(true);
                return validation.valid;
            }
            return unpublishTemplateNow();
        },
        [runValidation, unpublishTemplateNow]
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
        saveState,
        publishing,
        dirty,
        statusMessage,
        errorMessage,
        setErrorMessage,
        validationReport,
        versions,
        versionsLoading,
        auditLogs,
        auditLoading,
        isValidationOpen,
        setIsValidationOpen,
        isVersionsOpen,
        setIsVersionsOpen,
        isPublishDialogOpen,
        setIsPublishDialogOpen,
        isAuditOpen,
        setIsAuditOpen,
        isPreviewOpen,
        setIsPreviewOpen,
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
        runValidation,
        fetchVersions,
        createVersionCheckpoint,
        restoreVersion,
        fetchAuditLogs,
        publishTemplateNow,
        unpublishTemplateNow,
        archiveCurrentTemplate,
        restoreArchiveCurrentTemplate,
        duplicateCurrentTemplate,
        togglePublish,
        ...selection,
    };
}
