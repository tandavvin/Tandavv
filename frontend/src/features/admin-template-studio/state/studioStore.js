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
    serializeStudioConfig,
    updateStudioNode,
} from "../utils/treeUtils";
import { createPageNode } from "../utils/elementUtils";
import { validateStudioTemplate } from "../utils/schemaValidator";
import { saveStudioTemplateDraft } from "../services/studioService";
import { publishStudioTemplate } from "../services/templatePublishService";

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
        setSelectedPageId,
        setSelectedNodeId,
        selectNode,
    } = selection;
    const [viewport, setViewport] = useState("desktop"); // desktop | tablet | mobile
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
            setDirty(false);
            setErrorMessage("");
        },
        [resetHistory, setSelectedPageId, setSelectedNodeId]
    );

    const navigatorTree = useMemo(
        () => buildNavigatorTree(studioConfig, templateMeta.name),
        [studioConfig, templateMeta.name]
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
        ({ fromSectionId, elementId = null, toSectionId, beforeElementId = null }) => {
            let nextSelected = null;
            mutateConfig((prev) => {
                const { nextConfig, selectedNodeId: nextNodeId } = moveStudioElement(prev, {
                    pageId: selectedPageId,
                    fromSectionId,
                    elementId,
                    toSectionId,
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
        (sectionId, elementId, action) => {
            let nextSelected = null;
            mutateConfig((prev) => {
                const { nextConfig, selectedNodeId: nextNodeId } = mutateContainerChild(prev, {
                    pageId: selectedPageId,
                    sectionId,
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

    const addPage = useCallback(
        ({ name, slug }) => {
            let createdPage = null;
            mutateConfig((prev) => {
                const existingPages = prev.pages || [];
                const pageNode = createPageNode({ name, slug, existingPages });
                if (existingPages.some((p) => p.slug === pageNode.slug)) {
                    return prev;
                }
                createdPage = pageNode;
                return {
                    ...prev,
                    pages: [...existingPages, pageNode],
                };
            });
            if (createdPage) {
                selectNode(`page:${createdPage.id}`);
            }
            return Boolean(createdPage);
        },
        [mutateConfig, selectNode]
    );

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
        activePage,
        viewport,
        setViewport,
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
        deleteNode,
        moveSection,
        addPage,
        saveDraft,
        togglePublish,
        ...selection,
    };
}
