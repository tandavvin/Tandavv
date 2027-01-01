// src/features/admin-template-studio/components/StudioCanvas.jsx

import CanvasRenderer from "../canvas/CanvasRenderer";

export default function StudioCanvas({ studio }) {
    const {
        templateMeta,
        studioConfig,
        activePage,
        viewport,
        selectedNodeId,
        selectNode,
        insertItem,
        moveElement,
        mutateChildElement,
        moveSection,
        deleteNode,
    } = studio;

    return (
        <main className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-slate-200/80">
            <CanvasRenderer
                templateMeta={templateMeta}
                studioConfig={studioConfig}
                activePage={activePage}
                viewport={viewport}
                selectedNodeId={selectedNodeId}
                onSelectNode={selectNode}
                onDropInsert={(payload) => insertItem(payload)}
                onMoveElement={moveElement}
                onMutateChildElement={mutateChildElement}
                onMoveSection={moveSection}
                onDeleteNode={deleteNode}
            />
        </main>
    );
}
