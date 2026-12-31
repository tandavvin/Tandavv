// src/features/templates/runtime/ComponentRenderer.jsx

import ElementRenderer from "../shared/sections/Custom/ElementRenderer";
import { isRenderableElementKind } from "./registries/componentRegistry";

export default function ComponentRenderer(props) {
    if (!isRenderableElementKind(props?.kind)) {
        return null;
    }

    return <ElementRenderer {...props} />;
}
