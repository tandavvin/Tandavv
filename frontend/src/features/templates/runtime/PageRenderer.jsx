// src/features/templates/runtime/PageRenderer.jsx

import SectionRenderer from "./SectionRenderer";
import { getSectionConfig } from "../utils/templateHelpers";

const isSectionVisible = (config, id) => {
    if (id === "navbar") return true;
    return getSectionConfig(config, id)?.visible !== false;
};

export default function PageRenderer({
    templateId,
    config,
    editor = false,
    activeSection = null,
    selectedElement = null,
    onSelectSection,
    onSelectChildElement,
    onMutateSection,
    onMutateContainerChild,
    onDropComponent,
    onDropComponentInContainer,
    darkMode = false,
    onToggleDarkMode,
    isLoggedIn = false,
    user = null,
    onLogout,
    onOpenAuth,
    storeSlug = null,
}) {
    const sections = Array.isArray(config?.sections) ? config.sections : [];
    const visibleSections = sections.filter((section) =>
        isSectionVisible(config, section.id)
    );

    return (
        <>
            {visibleSections.map((section, idx) => (
                <SectionRenderer
                    key={section.id}
                    templateId={templateId}
                    section={section}
                    index={idx}
                    total={visibleSections.length}
                    config={config}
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
                    onToggleDarkMode={onToggleDarkMode}
                    isLoggedIn={isLoggedIn}
                    user={user}
                    onLogout={onLogout}
                    onOpenAuth={onOpenAuth}
                    storeSlug={storeSlug}
                />
            ))}
        </>
    );
}
