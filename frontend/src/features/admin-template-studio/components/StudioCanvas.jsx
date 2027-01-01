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
        <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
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
