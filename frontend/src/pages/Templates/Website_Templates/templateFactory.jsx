// src/pages/Templates/Website_Templates/templateFactory.jsx
//
// Shared builder connecting each dedicated Website_Template design spec to Storefront,
// preserving visual editor controls, multi-page projection, and customer auth hooks.

import { useMemo } from "react";
import Storefront from "../../../Templates/Storefront";

export function createWebsiteTemplate({
    slug,
    name,
    category,
    defaultTheme,
    rootClassName = "",
    sectionClassNames = {},
}) {
    function TemplateComponent({ config = {}, ...rest }) {
        const mergedConfig = useMemo(() => {
            if (!defaultTheme) return config;
            return {
                ...config,
                templateId: config.templateId || slug,
                theme: {
                    ...defaultTheme,
                    ...(config.theme || {}),
                },
            };
        }, [config]);

        return (
            <div data-template-slug={slug} className="min-h-full">
                <Storefront
                    {...rest}
                    config={mergedConfig}
                    rootClassName={rootClassName}
                    sectionClassNames={sectionClassNames}
                />
            </div>
        );
    }

    TemplateComponent.displayName = name.replace(/\s+/g, "");
    TemplateComponent.templateMeta = {
        slug,
        name,
        category,
        defaultTheme,
        rootClassName,
        sectionClassNames,
    };

    return TemplateComponent;
}
