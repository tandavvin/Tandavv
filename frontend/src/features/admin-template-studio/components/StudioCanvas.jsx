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
        clipboard,
        selectedNodeId,
        selectedNodeIds,
        selectNode,
        clearMultiSelection,
        insertItem,
        moveElement,
        mutateChildElement,
        moveSection,
        updateSelectedNode,
        beginNodeInteraction,
        previewSelectedNode,
        commitNodeInteraction,
        cancelNodeInteraction,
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
                panX={panX}
                onChangePanX={setPanX}
                panY={panY}
                onChangePanY={setPanY}
                panMode={panMode}
                onTogglePanMode={setPanMode}
                artboardView={artboardView}
                onToggleArtboardView={setArtboardView}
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
                onUpdateSelectedNode={updateSelectedNode}
                onBeginInteraction={beginNodeInteraction}
                onPreviewSelectedNode={previewSelectedNode}
                onCommitInteraction={commitNodeInteraction}
                onCancelInteraction={cancelNodeInteraction}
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
