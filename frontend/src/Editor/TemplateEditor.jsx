// Editor/TemplateEditor.jsx

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";

import { WebsiteTemplateRenderer } from "../pages/Templates/Website_Templates";
import EditorSidebar from "./Sidebar/EditorSidebar";
import UpgradeElementModal from "./Sidebar/UpgradeElementModal";
import PropertiesInspector from "./Properties/PropertiesInspector";
import TopToolbar from "./Toolbar/TopToolbar";
import { AddSectionModal, PublishModal } from "./modals";
import { configFromDoc, configToPayload, CORE_IDS, createPage } from "./storeConfig";
import { CUSTOM_TYPES, makeCustomSection, nextSectionId } from "./customSectionsConfig";
import { makeContainerChild, makeElementData } from "./elementCatalog";
import { canUseElement, ELEMENTS_BY_ID } from "./Registry/componentRegistry";
import { canUseSection } from "./Registry/sectionRegistry";
import { NAVBAR_PRESETS } from "./navbarConfig";
import { switchHeroVariant } from "./heroConfig";
import { apiFetch, getStoredUser, isUnauthorized } from "../utils/api";
import { useHistoryState } from "../utils/useHistoryState";

const EMPTY_CONFIG = configFromDoc({});

const CORE_CONTENT_KEYS = [
    "hero",
    "products",
    "about",
    "testimonials",
];

// Copy the currently edited page's root aliases into its pages[] entry.
function syncPageData(config, pageId) {
    const pages = Array.isArray(config.pages) ? config.pages : [];

    return pages.map((page) => {
        if (page.id !== pageId) return page;

        return {
            ...page,
            sections: config.sections || page.sections || [],
            content: {
                ...(page.content || {}),
                ...Object.fromEntries(
                    CORE_CONTENT_KEYS.map((key) => [
                        key,
                        config[key] ?? page.content?.[key],
                    ])
                ),
            },
            custom: config.custom ?? page.custom ?? {},
            seo: config.seo ?? page.seo ?? {},
        };
    });
}

// Project a page into the root-level fields used by existing editor components.
function projectPage(config, page) {
    if (!page) return config;

    return {
        ...config,
        hero: page.content?.hero,
        products: page.content?.products,
        about: page.content?.about,
        testimonials: page.content?.testimonials,
        sections: page.sections || [],
        custom: page.custom || {},
        seo: page.seo || {},
    };
}

export default function TemplateEditor() {
    const { storeId } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const user = getStoredUser();

    const {
        state: config,
        set: setHistoryConfig,
        undo,
        redo,
        reset,
        canUndo,
        canRedo,
    } = useHistoryState(EMPTY_CONFIG);

    const [loaded, setLoaded] = useState({ id: null, error: "" });
    const [meta, setMeta] = useState({
        storeId: storeId || "",
        published: false,
        slug: "",
        templateId: "modern-store",
        plan: "starter",
        entitlements: null,
        domains: [],
    });
    const [upgradePrompt, setUpgradePrompt] = useState(null);
    const [savedConfig, setSavedConfig] = useState(null);
    const [saving, setSaving] = useState(false);

    // Multi-page editor state
    const [selectedPageId, setSelectedPageId] = useState("home");

    // Professional Editor State
    const [selectedElement, setSelectedElement] = useState({
        type: "section",
        id: "hero",
    });
    const [viewport, setViewport] = useState("responsive");
    const [isPropertiesOpen, setIsPropertiesOpen] = useState(true);
    const [leftWidth, setLeftWidth] = useState(360);
    const [rightWidth, setRightWidth] = useState(320);
    const [modal, setModal] = useState(null);
    const [modalBusy, setModalBusy] = useState(false);
    const [modalError, setModalError] = useState("");

    const isResizingLeft = useRef(false);
    const isResizingRight = useRef(false);

    const hashId = useMemo(() => {
        try {
            return decodeURIComponent(location.hash.replace(/^#/, ""));
        } catch {
            return "";
        }
    }, [location.hash]);

    const setActiveSection = useCallback(
        (id) =>
            navigate(
                {
                    pathname: location.pathname,
                    search: location.search,
                    hash: id ? `#${id}` : "",
                },
                { replace: true }
            ),
        [navigate, location.pathname, location.search]
    );

    // Page-aware setter.
    // Existing editor components can continue updating config.hero,
    // config.sections, config.custom, etc. as before.
    const setConfig = useCallback(
        (updater) => {
            setHistoryConfig((previousConfig) => {
                const nextConfig =
                    typeof updater === "function"
                        ? updater(previousConfig)
                        : updater;

                if (!nextConfig) return previousConfig;

                return {
                    ...nextConfig,
                    pages: syncPageData(nextConfig, selectedPageId),
                };
            });
        },
        [setHistoryConfig, selectedPageId]
    );

    // Switch the editor to another page without losing the current page.
    const handleSelectPage = useCallback(
        (pageId) => {
            if (!pageId || pageId === selectedPageId) return;

            setHistoryConfig((previousConfig) => {
                // Preserve the current page before projecting another page.
                const updatedPages = syncPageData(
                    previousConfig,
                    selectedPageId
                );

                const updatedConfig = {
                    ...previousConfig,
                    pages: updatedPages,
                };

                const nextPage = updatedPages.find(
                    (page) => page.id === pageId
                );

                if (!nextPage) return previousConfig;

                return projectPage(updatedConfig, nextPage);
            });

            setSelectedPageId(pageId);

            const targetPage = config.pages?.find(
                (page) => page.id === pageId
            );

            const firstEditableSection =
                targetPage?.sections?.find(
                    (section) =>
                        section.id !== "navbar" &&
                        section.id !== "footer"
                )?.id || "hero";

            setSelectedElement({
                type: "section",
                id: firstEditableSection,
            });

            setActiveSection(firstEditableSection);
            setIsPropertiesOpen(true);
        },
        [config.pages, selectedPageId, setHistoryConfig, setActiveSection]
    );



    const handleAddPage = useCallback(
        ({ name, slug }) => {
            const cleanName = name.trim();
            const slugValue = slug
                .replace(/^\/+|\/+$/g, "")
                .toLowerCase();

            if (!cleanName || !slugValue) return false;

            const normalizedSlug = `/${slugValue}`;

            const existingPages = config.pages || [];

            // Check duplicate URLs before updating state.
            const alreadyExists = existingPages.some(
                (page) =>
                    page.slug?.toLowerCase() === normalizedSlug
            );

            if (alreadyExists) return false;

            // Generate a unique page ID.
            const baseId = slugValue.replace(/\//g, "-");

            const pageId = existingPages.some(
                (page) => page.id === baseId
            )
                ? `${baseId}-${Date.now()}`
                : baseId;

            const newPage = createPage({
                id: pageId,
                name: cleanName,
                slug: normalizedSlug,
            });

            setHistoryConfig((previousConfig) => {
                const updatedPages = syncPageData(
                    previousConfig,
                    selectedPageId
                );

                // Protect against a duplicate created by another update.
                if (
                    updatedPages.some(
                        (page) =>
                            page.slug?.toLowerCase() === normalizedSlug
                    )
                ) {
                    return previousConfig;
                }

                return projectPage(
                    {
                        ...previousConfig,
                        pages: [...updatedPages, newPage],
                    },
                    newPage
                );
            });

            setSelectedPageId(pageId);
            setSelectedElement({
                type: "section",
                id: "hero",
            });
            setActiveSection("hero");
            setIsPropertiesOpen(true);

            return true;
        },
        [
            config.pages,
            selectedPageId,
            setHistoryConfig,
            setActiveSection,
        ]
    );



    const handleRenamePage = useCallback(
        ({ pageId, name, slug }) => {
            const cleanName = name.trim();
            const normalizedSlug =
                slug === "/"
                    ? "/"
                    : `/${slug
                        .replace(/^\/+|\/+$/g, "")
                        .toLowerCase()}`;

            if (!cleanName || (normalizedSlug !== "/" && normalizedSlug === "")) {
                return false;
            }

            const existingPages = config.pages || [];

            const pageToRename = existingPages.find(
                (page) => page.id === pageId
            );

            if (!pageToRename) return false;

            // Home must always use "/".
            if (pageToRename.slug === "/" && normalizedSlug !== "/") {
                return false;
            }

            // Prevent duplicate URLs belonging to another page.
            const duplicate = existingPages.some(
                (page) =>
                    page.id !== pageId &&
                    page.slug?.toLowerCase() === normalizedSlug
            );

            if (duplicate) return false;

            setHistoryConfig((previousConfig) => ({
                ...previousConfig,
                pages: (previousConfig.pages || []).map((page) =>
                    page.id === pageId
                        ? {
                            ...page,
                            name: cleanName,
                            slug: normalizedSlug,
                        }
                        : page
                ),
            }));

            return true;
        },
        [config.pages, setHistoryConfig]
    );



    const handleDeletePage = useCallback(
        (pageId) => {
            const existingPages = config.pages || [];

            const pageToDelete = existingPages.find(
                (page) => page.id === pageId
            );

            if (!pageToDelete || pageToDelete.slug === "/") {
                return false;
            }

            const remainingPages = existingPages.filter(
                (page) => page.id !== pageId
            );

            if (remainingPages.length === 0) return false;

            setHistoryConfig((previousConfig) => {
                const updatedPages = syncPageData(
                    previousConfig,
                    selectedPageId
                ).filter((page) => page.id !== pageId);

                if (!updatedPages.length) return previousConfig;

                const updatedConfig = {
                    ...previousConfig,
                    pages: updatedPages,
                };

                // If the active page is deleted, switch to Home.
                if (selectedPageId === pageId) {
                    const homePage =
                        updatedPages.find((page) => page.slug === "/") ||
                        updatedPages[0];

                    return projectPage(updatedConfig, homePage);
                }

                return updatedConfig;
            });

            if (selectedPageId === pageId) {
                const homePage =
                    remainingPages.find((page) => page.slug === "/") ||
                    remainingPages[0];

                setSelectedPageId(homePage.id);

                const firstSection =
                    homePage.sections?.find(
                        (section) =>
                            section.id !== "navbar" &&
                            section.id !== "footer"
                    )?.id || "hero";

                setSelectedElement({
                    type: "section",
                    id: firstSection,
                });

                setActiveSection(firstSection);
                setIsPropertiesOpen(true);
            }

            return true;
        },
        [
            config.pages,
            selectedPageId,
            setHistoryConfig,
            setActiveSection,
        ]
    );



    const PREVIEW_MODES = [
        { id: "responsive", label: "Responsive", width: "w-full min-h-full" },
        { id: "mobile", label: "Mobile (380px)", width: "w-[380px]" },
        { id: "tablet", label: "Tablet (768px)", width: "w-[768px]" },
        { id: "laptop", label: "Laptop (1024px)", width: "w-[1024px]" },
    ];

    // Load store configuration
    useEffect(() => {
        let cancelled = false;

        apiFetch(`/config?storeId=${encodeURIComponent(storeId)}`)
            .then((res) => {
                if (cancelled) return;

                const cfg = configFromDoc(res.data);

                const homePage =
                    cfg.pages?.find((page) => page.isHomePage) ||
                    cfg.pages?.find((page) => page.slug === "/") ||
                    cfg.pages?.[0];

                const initialPageId = homePage?.id || "home";
                const initialConfig = projectPage(cfg, homePage);

                reset(initialConfig);
                setSelectedPageId(initialPageId);
                setSavedConfig(initialConfig);

                setMeta({
                    storeId: res.data._id || storeId || "",
                    published: !!res.data.published,
                    slug: res.data.slug || "",
                    templateId: res.data.templateId || "modern-store",
                    plan: res.data.plan || "starter",
                    entitlements: null,
                    domains: [],
                });

                const resolvedStoreId = String(res.data._id || storeId || "");
                Promise.all([
                    apiFetch("/domains/overview").catch(() => null),
                    resolvedStoreId
                        ? apiFetch(
                              `/subscriptions/store/${encodeURIComponent(resolvedStoreId)}/entitlements`
                          ).catch(() => null)
                        : Promise.resolve(null),
                ])
                    .then(([domainRes, entRes]) => {
                        if (cancelled) return;
                        const itemsList = Array.isArray(domainRes?.data?.items)
                            ? domainRes.data.items
                            : [];
                        const match = itemsList.find(
                            (item) =>
                                String(item?.store?.id || "") === resolvedStoreId
                        );
                        const liveEntitlements =
                            entRes?.data || match?.entitlements || null;
                        setMeta((prev) => ({
                            ...prev,
                            plan:
                                liveEntitlements?.effectivePlan ||
                                match?.store?.plan ||
                                prev.plan,
                            entitlements: liveEntitlements,
                            domains: Array.isArray(match?.domains)
                                ? match.domains
                                : prev.domains,
                        }));
                    })
                    .catch(() => {
                        // Optional entitlement & domain overview fetch; fallback plan still applies
                    });

                if (!window.location.hash) {
                    const firstSection =
                        homePage?.sections?.find(
                            (section) =>
                                section.id !== "navbar" &&
                                section.id !== "footer"
                        )?.id || "hero";

                    navigate(
                        {
                            pathname: window.location.pathname,
                            search: window.location.search,
                            hash: `#${firstSection}`,
                        },
                        { replace: true }
                    );
                }

                setLoaded({ id: storeId, error: "" });
            })
            .catch((err) => {
                if (cancelled) return;

                if (isUnauthorized(err)) {
                    navigate("/login", { replace: true });
                } else {
                    setLoaded({ id: storeId, error: err.message });
                }
            });

        return () => {
            cancelled = true;
        };
    }, [storeId, navigate, reset]);

    // Resizable panels handlers
    useEffect(() => {
        const onMove = (e) => {
            if (isResizingLeft.current) {
                if (e.clientX > 280 && e.clientX < 500) {
                    setLeftWidth(e.clientX);
                }
            }

            if (isResizingRight.current) {
                const newWidth = window.innerWidth - e.clientX;

                if (newWidth > 260 && newWidth < 480) {
                    setRightWidth(newWidth);
                }
            }
        };

        const onUp = () => {
            isResizingLeft.current = false;
            isResizingRight.current = false;
        };

        window.addEventListener("mousemove", onMove);
        window.addEventListener("mouseup", onUp);

        return () => {
            window.removeEventListener("mousemove", onMove);
            window.removeEventListener("mouseup", onUp);
        };
    }, []);

    // Save the selected page along with the global store configuration.
    const save = useCallback(
        async (snapshot) => {
            setSaving(true);

            try {
                await apiFetch(
                    `/config?storeId=${encodeURIComponent(storeId)}`,
                    {
                        method: "PUT",
                        body: configToPayload(snapshot, selectedPageId),
                    }
                );

                setSavedConfig(snapshot);
            } catch (err) {
                console.error("Save failed:", err);
                if (err?.status === 403 && err?.message) {
                    const matched = Array.from(ELEMENTS_BY_ID.values()).find((el) =>
                        err.message.toLowerCase().includes(el.name.toLowerCase())
                    );
                    setUpgradePrompt(
                        matched || {
                            name: "Restricted Element",
                            desc: err.message,
                            requiredPlan:
                                String(meta?.plan || "starter").toLowerCase() === "starter"
                                    ? "pro"
                                    : "business_growth",
                        }
                    );
                }
            } finally {
                setSaving(false);
            }
        },
        [storeId, selectedPageId, meta?.plan]
    );

    // Auto-save
    useEffect(() => {
        if (!loaded.id || savedConfig === config || saving) return;

        const timer = setTimeout(() => save(config), 1000);

        return () => clearTimeout(timer);
    }, [config, loaded.id, savedConfig, saving, save]);

    const scrollToSection = useCallback((id) => {
        if (!id) return;
        setTimeout(() => {
            document.getElementById(`sec-${id}`)?.scrollIntoView({
                behavior: "smooth",
                block: "center",
            });
        }, 60);
    }, []);

    const insertCustomSection = useCallback(
        (type, customLabel = "", overrides = {}, targetId = null, position = "after") => {
            const existingIds = (config.sections || []).map((s) => s.id);
            const newId = nextSectionId(type, existingIds);
            const specLabel = customLabel?.trim() || CUSTOM_TYPES[type]?.label || "Section";
            const newCfg = makeCustomSection(type, overrides);

            setConfig((prev) => {
                const prevSections = Array.isArray(prev.sections) ? [...prev.sections] : [];
                const entry = { id: newId, label: specLabel, type };

                let insertIdx = prevSections.findIndex((s) => s.id === (targetId || hashId));
                if (insertIdx < 0) {
                    const footerIdx = prevSections.findIndex((s) => s.id === "footer");
                    insertIdx = footerIdx >= 0 ? footerIdx : prevSections.length;
                } else if (position === "after") {
                    if (prevSections[insertIdx]?.id === "footer") {
                        // Insert just before footer when footer is selected
                    } else {
                        insertIdx += 1;
                    }
                } else if (prevSections[insertIdx]?.id === "navbar") {
                    insertIdx += 1;
                }

                prevSections.splice(insertIdx, 0, entry);

                return {
                    ...prev,
                    sections: prevSections,
                    custom: {
                        ...(prev.custom || {}),
                        [newId]: newCfg,
                    },
                };
            });

            setActiveSection(newId);
            setSelectedElement({
                type: "section",
                id: newId,
                label: specLabel,
                subTarget: "section",
            });
            setIsPropertiesOpen(true);
            scrollToSection(newId);
            return newId;
        },
        [config.sections, hashId, setConfig, setActiveSection, scrollToSection]
    );

    const effectivePlan = String(
        meta?.entitlements?.effectivePlan || meta?.plan || "starter"
    ).toLowerCase();

    const isItemEntitled = useCallback(
        (item) => {
            if (!item) return true;
            if (Array.isArray(item.requiredComponents)) {
                return canUseSection(effectivePlan, item);
            }
            if (item.requiredPlan) {
                return canUseElement(effectivePlan, item.requiredPlan);
            }
            return true;
        },
        [effectivePlan]
    );

    const handleAddComponent = useCallback(
        (item, dropTargetId = null, position = "after") => {
            if (!item) return;

            if (!isItemEntitled(item)) {
                setUpgradePrompt(item);
                return;
            }

            const libraryElementId = item.libraryElementId || item.id || "";

            if (item.actionType === "navbar_preset") {
                const preset = NAVBAR_PRESETS.find((p) => p.id === item.presetId);
                if (preset) {
                    setConfig((prev) => ({
                        ...prev,
                        navbar: {
                            ...prev.navbar,
                            ...preset.patch,
                        },
                    }));
                }
                setActiveSection("navbar");
                setSelectedElement({
                    type: "section",
                    id: "navbar",
                    label: "Navbar",
                    subTarget: "preset",
                });
                setIsPropertiesOpen(true);
                scrollToSection("navbar");
                return;
            }

            if (item.actionType === "hero_variant") {
                setConfig((prev) => ({
                    ...prev,
                    hero: {
                        ...switchHeroVariant(prev.hero || {}, item.variantId),
                        visible: true,
                    },
                }));
                setActiveSection("hero");
                setSelectedElement({
                    type: "section",
                    id: "hero",
                    label: "Hero",
                    subTarget: "layout",
                });
                setIsPropertiesOpen(true);
                scrollToSection("hero");
                return;
            }

            if (item.actionType === "core_focus" && item.sectionId) {
                const targetCore = item.sectionId;
                setConfig((prev) => ({
                    ...prev,
                    [targetCore]: {
                        ...(prev[targetCore] || {}),
                        visible: true,
                    },
                }));
                setActiveSection(targetCore);
                setSelectedElement({
                    type: "section",
                    id: targetCore,
                    label: targetCore,
                    subTarget: "section",
                });
                setIsPropertiesOpen(true);
                scrollToSection(targetCore);
                return;
            }

            if (item.actionType === "element") {
                const activeCustom = config.custom?.[hashId];
                if (!dropTargetId && activeCustom?.type === "container") {
                    const child = makeContainerChild(item.elementKind, {
                        ...(item.elementOverrides || {}),
                        ...(libraryElementId ? { libraryElementId } : {}),
                    });
                    setConfig((prev) => {
                        const curr = prev.custom?.[hashId];
                        if (!curr) return prev;
                        return {
                            ...prev,
                            custom: {
                                ...prev.custom,
                                [hashId]: {
                                    ...curr,
                                    elements: [...(curr.elements || []), child],
                                },
                            },
                        };
                    });
                    setSelectedElement({
                        type: "child",
                        sectionId: hashId,
                        elementId: child.id,
                        label: child.label,
                    });
                    setIsPropertiesOpen(true);
                    return;
                }

                insertCustomSection(
                    "element",
                    item.name,
                    {
                        kind: item.elementKind,
                        ...(libraryElementId ? { libraryElementId } : {}),
                        data: makeElementData(
                            item.elementKind,
                            item.elementOverrides || {}
                        ),
                    },
                    dropTargetId,
                    position
                );
                return;
            }

            if (item.actionType === "section") {
                insertCustomSection(
                    item.sectionType || "text",
                    item.sectionLabel || item.name,
                    {
                        ...(item.sectionOverrides || {}),
                        ...(libraryElementId ? { libraryElementId } : {}),
                    },
                    dropTargetId,
                    position
                );
            }
        },
        [config.custom, hashId, isItemEntitled, setConfig, setActiveSection, scrollToSection, insertCustomSection]
    );

    const handleDropComponentInContainer = useCallback(
        (containerSectionId, item) => {
            if (!item) return;
            if (!isItemEntitled(item)) {
                setUpgradePrompt(item);
                return;
            }
            if (item.actionType !== "element") {
                handleAddComponent(item, containerSectionId, "after");
                return;
            }

            const libraryElementId = item.libraryElementId || item.id || "";
            const child = makeContainerChild(item.elementKind, {
                ...(item.elementOverrides || {}),
                ...(libraryElementId ? { libraryElementId } : {}),
            });
            setConfig((prev) => {
                const curr = prev.custom?.[containerSectionId];
                if (!curr) return prev;
                return {
                    ...prev,
                    custom: {
                        ...prev.custom,
                        [containerSectionId]: {
                            ...curr,
                            elements: [...(curr.elements || []), child],
                        },
                    },
                };
            });
            setActiveSection(containerSectionId);
            setSelectedElement({
                type: "child",
                sectionId: containerSectionId,
                elementId: child.id,
                label: child.label,
            });
            setIsPropertiesOpen(true);
        },
        [handleAddComponent, isItemEntitled, setConfig, setActiveSection]
    );

    const handleMutateSection = useCallback(
        (sectionId, action) => {
            if (!sectionId) return;

            if (action === "up" || action === "down") {
                setConfig((prev) => {
                    const list = [...(prev.sections || [])];
                    const idx = list.findIndex((s) => s.id === sectionId);
                    if (idx < 0) return prev;
                    const targetIdx = action === "up" ? idx - 1 : idx + 1;
                    if (targetIdx < 0 || targetIdx >= list.length) return prev;
                    if (list[targetIdx].id === "navbar" || list[targetIdx].id === "footer") {
                        return prev;
                    }
                    const [moved] = list.splice(idx, 1);
                    list.splice(targetIdx, 0, moved);
                    return { ...prev, sections: list };
                });
                return;
            }

            if (action === "hide" && CORE_IDS.has(sectionId) && sectionId !== "navbar") {
                setConfig((prev) => ({
                    ...prev,
                    [sectionId]: {
                        ...(prev[sectionId] || {}),
                        visible: false,
                    },
                }));
                setActiveSection("hero");
                setSelectedElement({ type: "section", id: "hero" });
                return;
            }

            if (action === "duplicate" && !CORE_IDS.has(sectionId)) {
                const srcSection = (config.sections || []).find((s) => s.id === sectionId);
                const srcCustom = config.custom?.[sectionId];
                if (!srcCustom) return;
                insertCustomSection(
                    srcCustom.type || "text",
                    `${srcSection?.label || "Copy"} Copy`,
                    JSON.parse(JSON.stringify(srcCustom)),
                    sectionId,
                    "after"
                );
                return;
            }

            if (action === "delete" && !CORE_IDS.has(sectionId)) {
                setConfig((prev) => {
                    const nextCustom = { ...(prev.custom || {}) };
                    delete nextCustom[sectionId];
                    return {
                        ...prev,
                        sections: (prev.sections || []).filter((s) => s.id !== sectionId),
                        custom: nextCustom,
                    };
                });
                setActiveSection("hero");
                setSelectedElement({ type: "section", id: "hero" });
            }
        },
        [config.sections, config.custom, setConfig, setActiveSection, insertCustomSection]
    );

    const handleMutateContainerChild = useCallback(
        (sectionId, childId, action) => {
            let nextSelectedId = null;

            setConfig((prev) => {
                const container = prev.custom?.[sectionId];
                if (!container) return prev;
                const elements = [...(container.elements || [])];
                const idx = elements.findIndex((el) => el.id === childId);
                if (idx < 0) return prev;

                if (action === "up" && idx > 0) {
                    const [item] = elements.splice(idx, 1);
                    elements.splice(idx - 1, 0, item);
                } else if (action === "down" && idx < elements.length - 1) {
                    const [item] = elements.splice(idx, 1);
                    elements.splice(idx + 1, 0, item);
                } else if (action === "duplicate") {
                    const orig = elements[idx];
                    const cloneChild = makeContainerChild(orig.kind, {
                        ...orig.data,
                        label: `${orig.label || orig.kind} Copy`,
                        styles: orig.styles,
                        layout: orig.layout,
                        customCss: orig.customCss,
                    });
                    elements.splice(idx + 1, 0, cloneChild);
                    nextSelectedId = cloneChild.id;
                } else if (action === "delete") {
                    elements.splice(idx, 1);
                }

                return {
                    ...prev,
                    custom: {
                        ...prev.custom,
                        [sectionId]: {
                            ...container,
                            elements,
                        },
                    },
                };
            });

            if (action === "delete") {
                setSelectedElement({ type: "section", id: sectionId });
            } else if (nextSelectedId) {
                setSelectedElement({
                    type: "child",
                    sectionId,
                    elementId: nextSelectedId,
                });
            }
        },
        [setConfig]
    );

    const publish = async (published, slug) => {
        setModalBusy(true);
        setModalError("");

        try {
            const res = await apiFetch(`/config/${storeId}/publish`, {
                method: "PATCH",
                body: { published, slug },
            });

            setMeta((prev) => ({
                ...prev,
                published: !!res.data.published,
                slug: res.data.slug || "",
                plan: res.data.plan || prev.plan,
            }));

            setModal(null);
        } catch (err) {
            setModalError(err.message);
        } finally {
            setModalBusy(false);
        }
    };

    if (loaded.error) {
        return (
            <div className="flex h-screen items-center justify-center bg-gray-50">
                <div className="rounded-xl border bg-white p-6 text-center shadow">
                    <h2 className="font-bold text-gray-900">
                        Failed to load store
                    </h2>

                    <p className="mt-1 text-xs text-gray-500">
                        {loaded.error}
                    </p>

                    <button
                        onClick={() => navigate("/dashboard")}
                        className="mt-4 rounded-lg bg-orange-600 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                    >
                        Back to Dashboard
                    </button>
                </div>
            </div>
        );
    }

    if (!loaded.id) {
        return (
            <div className="flex h-screen items-center justify-center bg-gray-50 text-xs text-gray-500 font-medium">
                <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-orange-600 border-t-transparent" />
                Initializing professional editor workspace...
            </div>
        );
    }

    return (
        <div className="flex h-screen w-full flex-col overflow-hidden bg-gray-100 font-sans select-none">
            <TopToolbar
                config={config}
                meta={meta}
                canUndo={canUndo}
                canRedo={canRedo}
                undo={undo}
                redo={redo}
                saving={saving}
                savedConfig={savedConfig}
                configState={config}
                viewport={viewport}
                setViewport={setViewport}
                onPublish={() => setModal("publish")}
                navigate={navigate}
            />

            <div className="flex flex-1 overflow-hidden relative">
                <EditorSidebar
                    leftWidth={leftWidth}
                    config={config}
                    setConfig={setConfig}
                    activeSection={hashId}
                    setActiveSection={(id) => {
                        setActiveSection(id);
                        if (id) {
                            setSelectedElement({ type: "section", id });
                            setIsPropertiesOpen(true);
                        }
                    }}
                    selectedElement={selectedElement}
                    setSelectedElement={setSelectedElement}
                    onSelectComponent={(item) => handleAddComponent(item)}
                    onSelectElement={(elSelection) => {
                        if (elSelection?.sectionId) {
                            setActiveSection(elSelection.sectionId);
                        } else if (elSelection?.id) {
                            setActiveSection(elSelection.id);
                        }
                        setSelectedElement(elSelection);
                        setIsPropertiesOpen(true);
                    }}
                    openAddModal={() => setModal("addSection")}
                    selectedPageId={selectedPageId}
                    onSelectPage={handleSelectPage}
                    onAddPage={handleAddPage}
                    onRenamePage={handleRenamePage}
                    onDeletePage={handleDeletePage}
                    storeMeta={meta}
                    onRequestUpgrade={(item) => setUpgradePrompt(item)}
                />

                <div
                    onMouseDown={(e) => {
                        e.preventDefault();
                        isResizingLeft.current = true;
                    }}
                    className="w-1 cursor-col-resize bg-gray-200 hover:bg-orange-500 transition-colors z-10"
                />

                <main className="flex flex-1 flex-col overflow-hidden bg-gray-200 relative">
                    <div className="flex-1 overflow-auto p-8 flex items-start justify-center [scrollbar-width:thin]">
                        <div
                            className={`bg-white shadow-2xl transition-all duration-300 rounded-lg overflow-hidden my-auto ${PREVIEW_MODES.find((m) => m.id === viewport)?.width ||
                                "w-full h-full min-h-full"
                                }`}
                        >
                            <WebsiteTemplateRenderer
                                templateSlug={config?.templateId}
                                config={config}
                                editor
                                activeSection={hashId}
                                selectedElement={selectedElement}
                                onSelectSection={(id, targetInfo = {}) => {
                                    setActiveSection(id);
                                    const sectionLabel =
                                        (config.sections || []).find((s) => s.id === id)?.label ||
                                        id;
                                    const subInfo =
                                        typeof targetInfo === "string"
                                            ? { subKey: targetInfo }
                                            : targetInfo || {};
                                    setSelectedElement({
                                        type: "section",
                                        id,
                                        label: sectionLabel,
                                        subKey: subInfo.subKey || "section",
                                        elementKind: subInfo.kind || "section",
                                        elementLabel: subInfo.label || sectionLabel,
                                        itemIndex:
                                            typeof subInfo.itemIndex === "number"
                                                ? subInfo.itemIndex
                                                : null,
                                    });
                                    setIsPropertiesOpen(true);
                                }}
                                onSelectChildElement={(sectionId, child) => {
                                    setActiveSection(sectionId);
                                    setSelectedElement({
                                        type: "child",
                                        sectionId,
                                        elementId: child.id,
                                        label: child.label || child.kind,
                                    });
                                    setIsPropertiesOpen(true);
                                }}
                                onMutateSection={handleMutateSection}
                                onMutateContainerChild={handleMutateContainerChild}
                                onDropComponent={handleAddComponent}
                                onDropComponentInContainer={handleDropComponentInContainer}
                                isLoggedIn={false}
                                user={user}
                            />
                        </div>
                    </div>
                </main>

                {isPropertiesOpen && (
                    <div
                        onMouseDown={(e) => {
                            e.preventDefault();
                            isResizingRight.current = true;
                        }}
                        className="w-1 cursor-col-resize bg-gray-200 hover:bg-orange-500 transition-colors z-10"
                    />
                )}

                {isPropertiesOpen && (
                    <PropertiesInspector
                        rightWidth={rightWidth}
                        selectedElement={selectedElement}
                        config={config}
                        setConfig={setConfig}
                        onSelectElement={(elSelection) => {
                            if (elSelection?.sectionId) {
                                setActiveSection(elSelection.sectionId);
                            } else if (elSelection?.id) {
                                setActiveSection(elSelection.id);
                            }
                            setSelectedElement(elSelection);
                            setIsPropertiesOpen(true);
                        }}
                        onMutateSection={handleMutateSection}
                        onMutateContainerChild={handleMutateContainerChild}
                        onClose={() => setIsPropertiesOpen(false)}
                    />
                )}
            </div>

            {modal === "addSection" && (
                <AddSectionModal
                    onClose={() => setModal(null)}
                    onAdd={(type, name) => {
                        insertCustomSection(type, name);
                        setModal(null);
                    }}
                />
            )}

            {modal === "publish" && (
                <PublishModal
                    store={meta}
                    storeName={config.storeName}
                    busy={modalBusy}
                    error={modalError}
                    onClose={() => setModal(null)}
                    onPublish={publish}
                />
            )}

            <UpgradeElementModal
                open={Boolean(upgradePrompt)}
                element={upgradePrompt}
                currentPlan={effectivePlan}
                storeId={meta.storeId}
                templateId={meta.templateId}
                onClose={() => setUpgradePrompt(null)}
                onUpgrade={(checkoutUrl) => {
                    setUpgradePrompt(null);
                    navigate(checkoutUrl);
                }}
            />
        </div>
    );
}
