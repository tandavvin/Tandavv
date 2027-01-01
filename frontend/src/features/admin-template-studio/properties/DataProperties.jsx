// src/features/admin-template-studio/properties/DataProperties.jsx

import ApiLibraryPanel from "../api-library/ApiLibraryPanel";

export default function DataProperties({ nodeData, onUpdate }) {
    return (
        <ApiLibraryPanel
            dataSource={nodeData?.dataSource || null}
            onChangeDataSource={(nextSource) =>
                onUpdate((d) => {
                    d.dataSource = nextSource;
                })
            }
        />
    );
}
