// src/features/admin-template-studio/properties/ContentProperties.jsx

import DynamicFieldRenderer from "./DynamicFieldRenderer";

export default function ContentProperties({
    schema = [],
    nodeData,
    onUpdate,
}) {
    const contentFields = schema.filter((f) => f.tab === "content");
    return (
        <DynamicFieldRenderer
            fields={contentFields}
            nodeData={nodeData}
            onUpdate={onUpdate}
        />
    );
}
