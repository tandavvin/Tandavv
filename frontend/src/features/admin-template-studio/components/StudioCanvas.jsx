// src/features/admin-template-studio/components/StudioCanvas.jsx

import CanvasRenderer from "../canvas/CanvasRenderer";

export default function StudioCanvas({ studio }) {
    const {
        templateMeta,
        studioConfig,
        activePage,
        viewport,
        setViewport,
        zoom,
        setZoom,
        showRulers,
        setShowRulers,
        showGrid,
        setShowGrid,
        snapToGrid,
        setSnapToGrid,
        isFullscreenPreview,
        setIsFullscreenPreview,
        clipboard,
        selectedNodeId,
        selectedNodeIds,
        selectNode,
        clearMultiSelection,
        insertItem,
        moveElement,
        mutateChildElement,
        moveSection,
        copySelected,
        pasteClipboard,
        duplicateSelected,
        saveSelectedToLibrary,
        deleteNode,
        deleteSelectedNodes,
    } = studio;

    return (
        <main className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-slate-200/80">
            <CanvasRenderer
                templateMeta={templateMeta}
                studioConfig={studioConfig}
                activePage={activePage}
                viewport={viewport}
                onChangeViewport={setViewport}
                zoom={zoom}
                onChangeZoom={setZoom}
                showRulers={showRulers}
                onToggleRulers={setShowRulers}
                showGrid={showGrid}
                onToggleGrid={setShowGrid}
                snapToGrid={snapToGrid}
                onToggleSnap={setSnapToGrid}
                isFullscreenPreview={isFullscreenPreview}
                onToggleFullscreen={setIsFullscreenPreview}
                clipboard={clipboard}
                selectedNodeId={selectedNodeId}
                selectedNodeIds={selectedNodeIds}
                onSelectNode={selectNode}
                onClearMultiSelection={clearMultiSelection}
                onDropInsert={(payload) => insertItem(payload)}
                onMoveElement={moveElement}
                onMutateChildElement={mutateChildElement}
                onMoveSection={moveSection}
                onCopySelected={copySelected}
                onPasteClipboard={pasteClipboard}
                onDuplicateSelected={duplicateSelected}
                onSaveSectionToLibrary={saveSelectedToLibrary}
                onDeleteNode={deleteNode}
                onDeleteSelectedNodes={deleteSelectedNodes}
            />
        </main>
    );
}
