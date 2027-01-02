// src/features/templates/runtime/PageRenderer.jsx

import SectionRenderer from "./SectionRenderer";
import { getSectionConfig } from "../utils/templateHelpers";
import {
    buildPublishedInteractionCss,
    buildPublishedResponsiveCss,
} from "../../admin-template-studio/utils/layoutEngine";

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
    onNavigate,
    storeSlug = null,
}) {
    const sections = Array.isArray(config?.sections)
        ? config.sections
        : Array.isArray(config?.sectionsOrder)
        ? config.sectionsOrder
        : Array.isArray(config?.pages?.[0]?.sections)
        ? config.pages[0].sections
        : [];
    const visibleSections = sections.filter((section) =>
        isSectionVisible(config, section.id)
    );
    const runtimeStyleCss = !editor
        ? buildPublishedResponsiveCss(config)
        : buildPublishedInteractionCss(config);

    return (
        <>
            {runtimeStyleCss && <style>{runtimeStyleCss}</style>}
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
                    onNavigate={onNavigate}
                    storeSlug={storeSlug}
                />
            ))}
        </>
    );
}
