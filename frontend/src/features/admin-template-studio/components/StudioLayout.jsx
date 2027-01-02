// src/features/admin-template-studio/components/StudioLayout.jsx

import { useEffect, useRef, useState } from "react";
import { AlertCircle, X } from "lucide-react";
import StudioHeader from "./StudioHeader";
import StudioLeftPanel from "./StudioLeftPanel";
import StudioCanvas from "./StudioCanvas";
import StudioRightPanel from "./StudioRightPanel";
import MultiPageOverviewModal from "../page-manager/MultiPageOverviewModal";
import ValidationPanel from "./ValidationPanel";
import VersionHistoryModal from "./VersionHistoryModal";
import PublishDialog from "./PublishDialog";
import PreviewModal from "./PreviewModal";
import AuditLogModal from "./AuditLogModal";
import { getParentNodeId } from "../utils/layoutEngine";

function isEditableElement(target) {
    if (!target || !(target instanceof HTMLElement)) return false;
    const tag = target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
    return target.isContentEditable;
}

export default function StudioLayout({ studio, onBack }) {
    const [leftWidth, setLeftWidth] = useState(() => {
        try {
            if (typeof window !== "undefined" && window.localStorage) {
                const saved = Number(window.localStorage.getItem("tandav_studio_left_width_v1"));
                if (Number.isFinite(saved) && saved >= 260 && saved <= 480) return saved;
            }
        } catch {
            // ignore
        }
        return 340;
    });
    const [previewRevision, setPreviewRevision] = useState(null);
    const isResizingLeft = useRef(false);

    const {
        undo,
        redo,
        copySelected,
        cutSelected,
        pasteClipboard,
        duplicateSelected,
        selectAllOnPage,
        deleteSelectedNodes,
        selectedNodeId,
        selectedNodeIds,
        clearMultiSelection,
        saveDraft,
        dirty,
        zoom,
        setZoom,
        studioConfig,
        templateMeta,
        selectedPageId,
        selectNode,
        duplicatePage,
        isMultiPageOverviewOpen,
        setIsMultiPageOverviewOpen,
        isValidationOpen,
        setIsValidationOpen,
        validationReport,
        runValidation,
        isVersionsOpen,
        setIsVersionsOpen,
        versions,
        versionsLoading,
        createVersionCheckpoint,
        restoreVersion,
        isPublishDialogOpen,
        setIsPublishDialogOpen,
        publishTemplateNow,
        publishing,
        isAuditOpen,
        setIsAuditOpen,
        auditLogs,
        auditLoading,
        isPreviewOpen,
        setIsPreviewOpen,
    } = studio;

    useEffect(() => {
        if (!dirty) return undefined;
        const onBeforeUnload = (e) => {
            e.preventDefault();
            e.returnValue = "";
        };
        window.addEventListener("beforeunload", onBeforeUnload);
        return () => window.removeEventListener("beforeunload", onBeforeUnload);
    }, [dirty]);

    useEffect(() => {
        const handleMove = (e) => {
            if (!isResizingLeft.current) return;
            const nextW = Math.max(260, Math.min(480, e.clientX));
            setLeftWidth(nextW);
            try {
                window.localStorage?.setItem("tandav_studio_left_width_v1", String(nextW));
            } catch {
                // ignore
            }
        };
        const handleUp = () => {
            isResizingLeft.current = false;
        };
        window.addEventListener("mousemove", handleMove);
        window.addEventListener("mouseup", handleUp);
        return () => {
            window.removeEventListener("mousemove", handleMove);
            window.removeEventListener("mouseup", handleUp);
        };
    }, []);

    useEffect(() => {
        // Prevent Ctrl+Wheel / trackpad pinch browser zoom across Studio sidebars/header
        const blockBrowserPinchZoom = (e) => {
            if (e.ctrlKey || e.metaKey) {
                e.preventDefault();
            }
        };
        window.addEventListener("wheel", blockBrowserPinchZoom, { passive: false });
        return () => window.removeEventListener("wheel", blockBrowserPinchZoom);
    }, []);

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (isEditableElement(e.target)) return;

            const mod = e.ctrlKey || e.metaKey;
            const key = e.key.toLowerCase();

            if (mod && key === "s") {
                e.preventDefault();
                saveDraft?.();
                return;
            }
            if (mod && key === "z") {
                e.preventDefault();
                if (e.shiftKey) redo?.();
                else undo?.();
                return;
            }
            if (mod && key === "y") {
                e.preventDefault();
                redo?.();
                return;
            }
            if (mod && key === "c") {
                e.preventDefault();
                copySelected?.();
                return;
            }
            if (mod && key === "x") {
                e.preventDefault();
                cutSelected?.();
                return;
            }
            if (mod && key === "v") {
                e.preventDefault();
                pasteClipboard?.();
                return;
            }
            if (mod && key === "d") {
                e.preventDefault();
                duplicateSelected?.();
                return;
            }
            if (mod && key === "a") {
                e.preventDefault();
                selectAllOnPage?.();
                return;
            }
            if (mod && (key === "=" || key === "+")) {
                e.preventDefault();
                setZoom?.(Math.min(200, Math.round((zoom || 100) + 10)));
                return;
            }
            if (mod && key === "-") {
                e.preventDefault();
                setZoom?.(Math.max(25, Math.round((zoom || 100) - 10)));
                return;
            }
            if (mod && key === "0") {
                e.preventDefault();
                setZoom?.(100);
                return;
            }
            if (e.key === "Escape") {
                if (selectedNodeIds?.length > 1) {
                    e.preventDefault();
                    clearMultiSelection?.();
                    return;
                }
                const parentId = getParentNodeId(selectedNodeId);
                if (parentId) {
                    e.preventDefault();
                    selectNode?.(parentId);
                }
                return;
            }
            if (e.key === "Delete" || e.key === "Backspace") {
                e.preventDefault();
                deleteSelectedNodes?.();
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [
        clearMultiSelection,
        copySelected,
        cutSelected,
        deleteSelectedNodes,
        duplicateSelected,
        pasteClipboard,
        redo,
        saveDraft,
        selectAllOnPage,
        selectNode,
        selectedNodeId,
        selectedNodeIds,
        setZoom,
        undo,
        zoom,
    ]);

    return (
        <div className="flex h-screen w-full flex-col overflow-hidden bg-gray-100 font-sans select-none">
            <StudioHeader studio={studio} onBack={onBack} />

            {studio.errorMessage && (
                <div className="flex items-center justify-between gap-2 border-b border-red-200 bg-red-50 px-4 py-2 text-xs text-red-700">
                    <span className="inline-flex items-center gap-2 font-medium">
                        <AlertCircle size={14} />
                        {studio.errorMessage}
                    </span>
                    <button
                        type="button"
                        onClick={() => studio.setErrorMessage("")}
                        className="rounded p-0.5 hover:bg-red-100"
                    >
                        <X size={13} />
                    </button>
                </div>
            )}

            <div className="relative flex min-h-0 flex-1 overflow-hidden">
                <StudioLeftPanel studio={studio} leftWidth={leftWidth} />

                <div
                    onMouseDown={(e) => {
                        e.preventDefault();
                        isResizingLeft.current = true;
                    }}
                    className="z-10 w-1 cursor-col-resize bg-gray-200 transition-colors hover:bg-orange-500"
                />

                <StudioCanvas studio={studio} />
                <StudioRightPanel studio={studio} />
            </div>

            <MultiPageOverviewModal
                open={isMultiPageOverviewOpen}
                pages={studioConfig.pages}
                selectedPageId={selectedPageId}
                onClose={() => setIsMultiPageOverviewOpen(false)}
                onSelectPage={(pid) => selectNode(`page:${pid}`)}
                onDuplicatePage={duplicatePage}
            />

            <ValidationPanel
                open={isValidationOpen}
                report={validationReport}
                onClose={() => setIsValidationOpen(false)}
                onRevalidate={() => runValidation()}
                onSelectIssueNode={(nodeId) => selectNode(nodeId)}
                onOpenPublish={() => setIsPublishDialogOpen(true)}
            />

            <VersionHistoryModal
                open={isVersionsOpen}
                versions={versions}
                loading={versionsLoading}
                currentDraftConfig={studioConfig}
                publishedRevision={templateMeta.publishedRevision}
                onClose={() => setIsVersionsOpen(false)}
                onCreateCheckpoint={(sum) => createVersionCheckpoint(sum)}
                onRestoreVersion={(revNum) => restoreVersion(revNum)}
                onPreviewRevision={(rev) => {
                    setPreviewRevision(rev);
                    setIsPreviewOpen(true);
                }}
            />

            <PublishDialog
                open={isPublishDialogOpen}
                templateMeta={templateMeta}
                validationReport={validationReport}
                publishing={publishing}
                onClose={() => setIsPublishDialogOpen(false)}
                onConfirmPublish={(opts) => publishTemplateNow(opts)}
                onOpenValidation={() => {
                    runValidation();
                    setIsValidationOpen(true);
                }}
            />

            <PreviewModal
                open={isPreviewOpen}
                templateMeta={templateMeta}
                studioConfig={studioConfig}
                revisionOverride={previewRevision}
                onClose={() => {
                    setIsPreviewOpen(false);
                    setPreviewRevision(null);
                }}
            />

            <AuditLogModal
                open={isAuditOpen}
                logs={auditLogs}
                loading={auditLoading}
                onClose={() => setIsAuditOpen(false)}
            />
        </div>
    );
}
