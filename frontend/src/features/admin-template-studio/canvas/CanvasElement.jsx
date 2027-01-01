// src/features/admin-template-studio/canvas/CanvasElement.jsx
//
// Adapter translating Admin Studio element selection/drop actions cleanly onto runtime components.

import ComponentRenderer from "../../templates/runtime/ComponentRenderer";

export default function CanvasElement({
    element,
    selected = false,
    onSelect,
}) {
    if (!element) return null;

    return (
        <div
            onClick={(e) => {
                e.stopPropagation();
                onSelect?.(element);
            }}
            className={`relative rounded-lg transition ${
                selected ? "ring-2 ring-[#EA580C] ring-offset-2" : "hover:ring-1 hover:ring-orange-300"
            }`}
        >
            <ComponentRenderer
                kind={element.kind}
                data={element.data}
                styles={element.styles}
                layout={element.layout}
                customCss={element.customCss}
                editor
            />
        </div>
    );
}
