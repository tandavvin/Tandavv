// Editor/TemplateEditor.jsx

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";

import Storefront from "../Templates/Storefront";
import EditorSidebar from "./Sidebar/EditorSidebar";
import PropertiesInspector from "./Properties/PropertiesInspector";
import TopToolbar from "./Toolbar/TopToolbar";
import { AddSectionModal, NewStoreModal, PublishModal } from "./modals";
import { configFromDoc, configToPayload, createPage } from "./storeConfig";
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
    const [meta, setMeta] = useState({ published: false, slug: "" });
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
                    published: !!res.data.published,
                    slug: res.data.slug || "",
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
            } finally {
                setSaving(false);
            }
        },
        [storeId, selectedPageId]
    );

    // Auto-save
    useEffect(() => {
        if (!loaded.id || savedConfig === config || saving) return;

        const timer = setTimeout(() => save(config), 1000);

        return () => clearTimeout(timer);
    }, [config, loaded.id, savedConfig, saving, save]);

    const publish = async (published, slug) => {
        setModalBusy(true);
        setModalError("");

        try {
            const res = await apiFetch(`/config/${storeId}/publish`, {
                method: "PATCH",
                body: { published, slug },
            });

            setMeta({
                published: !!res.data.published,
                slug: res.data.slug || "",
            });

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
                    setActiveSection={setActiveSection}
                    setSelectedElement={setSelectedElement}
                    openAddModal={() => setModal("addSection")}
                    selectedPageId={selectedPageId}
                    onSelectPage={handleSelectPage}
                    onAddPage={handleAddPage}
                    onRenamePage={handleRenamePage}
                    onDeletePage={handleDeletePage}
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
                            <Storefront
                                config={config}
                                editor
                                activeSection={hashId}
                                onSelectSection={(id) => {
                                    setActiveSection(id);
                                    setSelectedElement({
                                        type: "section",
                                        id,
                                    });
                                    setIsPropertiesOpen(true);
                                }}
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
                        onClose={() => setIsPropertiesOpen(false)}
                    />
                )}
            </div>

            {modal === "newStore" && (
                <NewStoreModal
                    onClose={() => setModal(null)}
                    onCreate={(name, id) => { }}
                    busy={modalBusy}
                    error={modalError}
                />
            )}

            {modal === "addSection" && (
                <AddSectionModal
                    onClose={() => setModal(null)}
                    onAdd={(type, name) => { }}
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
        </div>
    );
}
