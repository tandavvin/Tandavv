// src/features/admin-template-studio/components/StudioRightPanel.jsx

import PropertiesPanel from "../properties/PropertiesPanel";

export default function StudioRightPanel({ studio }) {
    const {
        selectedNodeId,
        studioConfig,
        templateMeta,
        setTemplateMeta,
        viewport,
        setViewport,
        activePropertyTab,
        setActivePropertyTab,
        updateSelectedNode,
        mutateConfig,
        deleteNode,
    } = studio;

    return (
        <aside className="flex h-full w-80 shrink-0 flex-col border-l border-slate-200 bg-white">
            <PropertiesPanel
                selectedNodeId={selectedNodeId}
                studioConfig={studioConfig}
                templateMeta={templateMeta}
                setTemplateMeta={setTemplateMeta}
                viewport={viewport}
                onChangeViewport={setViewport}
                activeTab={activePropertyTab}
                setActiveTab={setActivePropertyTab}
                onUpdateNode={updateSelectedNode}
                onUpdateTheme={(key, val) =>
                    mutateConfig((prev) => ({
                        ...prev,
                        theme: { ...(prev.theme || {}), [key]: val },
                    }))
                }
                onDeleteNode={deleteNode}
            />
        </aside>
    );
}
