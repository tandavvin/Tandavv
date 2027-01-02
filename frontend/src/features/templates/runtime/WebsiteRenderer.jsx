// src/features/templates/runtime/WebsiteRenderer.jsx

import { useMemo, useState } from "react";
import { themeStyle, useGoogleFont } from "../../../utils/theme";
import {
    getTemplate,
    resolveVersionedTemplateConfig,
} from "./registries/templateRegistry";
import PageRenderer from "./PageRenderer";

export default function WebsiteRenderer({
    templateSlug,
    config = {},
    editor = false,
    activeSection = null,
    selectedElement = null,
    onSelectSection,
    onSelectChildElement,
    onMutateSection,
    onMutateContainerChild,
    onDropComponent,
    onDropComponentInContainer,
    isLoggedIn = false,
    user = null,
    onLogout,
    onOpenAuth,
    onNavigate,
    storeSlug = null,
}) {
    const [darkMode, setDarkMode] = useState(false);

    const resolvedTemplateId = templateSlug || config?.templateId || "";
    const templateDef = getTemplate(resolvedTemplateId);

    const mergedConfig = useMemo(
        () => resolveVersionedTemplateConfig(templateDef, config),
        [config, templateDef]
    );

    useGoogleFont(mergedConfig?.theme?.font);

    const rootClassName = templateDef?.rootClassName || "";

    return (
        <div
            id="top"
            data-template-id={resolvedTemplateId || "default"}
            data-template-version={mergedConfig?.templateVersion || templateDef?.version || "1.0.0"}
            style={themeStyle(mergedConfig?.theme)}
            onDragOver={(e) => {
                if (!editor) return;
                if (e.dataTransfer?.types?.includes("application/tandav-component")) {
                    e.preventDefault();
                }
            }}
            onDrop={(e) => {
                if (!editor) return;
                const raw = e.dataTransfer?.getData("application/tandav-component");
                if (!raw) return;
                e.preventDefault();
                try {
                    const payload = JSON.parse(raw);
                    onDropComponent?.(payload, null, "after");
                } catch {
                    // ignore invalid payload
                }
            }}
            className={`relative isolate min-h-full ${rootClassName}`.trim()}
        >
            <PageRenderer
                templateId={resolvedTemplateId || templateDef?.id}
                config={mergedConfig}
                editor={editor}
                activeSection={activeSection}
                selectedElement={selectedElement}
                onSelectSection={onSelectSection}
                onSelectChildElement={onSelectChildElement}
                onMutateSection={onMutateSection}
                onMutateContainerChild={onMutateContainerChild}
                onDropComponent={onDropComponent}
                onDropComponentInContainer={onDropComponentInContainer}
                darkMode={darkMode}
                onToggleDarkMode={() => setDarkMode((d) => !d)}
                isLoggedIn={isLoggedIn}
                user={user}
                onLogout={onLogout}
                onOpenAuth={onOpenAuth}
                onNavigate={onNavigate}
                storeSlug={storeSlug}
            />
        </div>
    );
}
