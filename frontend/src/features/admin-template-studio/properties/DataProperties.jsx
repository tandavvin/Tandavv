// src/features/admin-template-studio/properties/DataProperties.jsx

import ApiLibraryPanel from "../api-library/ApiLibraryPanel";

export default function DataProperties({ nodeInfo, nodeData, onUpdate }) {
    return (
        <ApiLibraryPanel
            nodeInfo={nodeInfo}
            dataSource={nodeData?.dataSource || null}
            onChangeDataSource={(nextSource) =>
                onUpdate((d) => {
                    d.dataSource = nextSource;
                })
            }
            onApplyMappedPreview={(mapped) =>
                onUpdate((d) => {
                    if (nodeInfo?.nodeType === "element") {
                        d.data = { ...(d.data || {}), ...mapped };
                    } else {
                        Object.assign(d, mapped);
                    }
                })
            }
        />
    );
}
