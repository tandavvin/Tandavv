// src/features/admin-template-studio/properties/LayoutProperties.jsx

import DynamicFieldRenderer from "./DynamicFieldRenderer";

export default function LayoutProperties({
    schema = [],
    nodeData,
    onUpdate,
}) {
    const layoutFields = schema.filter((f) => f.tab === "layout");
    return (
        <DynamicFieldRenderer
            fields={layoutFields}
            nodeData={nodeData}
            onUpdate={onUpdate}
        />
    );
}
