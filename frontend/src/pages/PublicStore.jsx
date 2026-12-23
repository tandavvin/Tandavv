// src/pages/PublicStore.jsx



import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { WebsiteTemplateRenderer } from "./Templates/Website_Templates";
import { configFromDoc } from "../Editor/storeConfig";
import { apiFetch } from "../utils/api";
import NotFound from "./NotFound";
import ProductDetails from "./ProductDetails";
import StoreAuthModal from "../components/StoreAuth/StoreAuthModal";

function upsertTag(selector, create) {
    let el = document.head.querySelector(selector);
    const created = !el;

    if (!el) {
        el = create();
        document.head.appendChild(el);
    }

    return { el, created };
}

// Updates a head element and remembers its original state for cleanup.
function updateHeadElement(selector, create, attribute, value, touched) {
    const { el, created } = upsertTag(selector, create);
    const previousValue = el.getAttribute(attribute);

    if (value === null || value === undefined || value === "") {
        el.removeAttribute(attribute);
    } else {
        el.setAttribute(attribute, value);
    }

    touched.push(() => {
        if (created) {
            el.remove();
        } else if (previousValue === null) {
            el.removeAttribute(attribute);
        } else {
            el.setAttribute(attribute, previousValue);
        }
    });
}

// Writes SEO details into the document head.
function useSeo(config, isProductPage = false) {
    useEffect(() => {
        if (!config) return;

        const seo = config.seo || {};
        const storeName = config.storeName || "Online Store";
        const previousTitle = document.title;
        const touched = [];

        const pageTitle = seo.title?.trim() || storeName;
        const socialTitle = seo.ogTitle?.trim() || pageTitle;
        const description = seo.description?.trim() || "";
        const socialDescription =
            seo.ogDescription?.trim() || description;

        // Use the current published URL by default.
        // A custom canonical URL can override it.
        const currentUrl =
            `${window.location.origin}${window.location.pathname}`;

        let canonicalUrl = currentUrl;

        if (seo.canonicalUrl?.trim()) {
            try {
                canonicalUrl = new URL(
                    seo.canonicalUrl.trim()
                ).href;
            } catch {
                canonicalUrl = currentUrl;
            }
        }

        document.title = pageTitle;

        const setMeta = (attribute, key, content) => {
            updateHeadElement(
                `meta[${attribute}="${key}"]`,
                () => {
                    const meta = document.createElement("meta");
                    meta.setAttribute(attribute, key);
                    return meta;
                },
                "content",
                content,
                touched
            );
        };

        // Search engine metadata
        setMeta("name", "description", description);
        setMeta(
            "name",
            "robots",
            seo.allowIndexing === false
                ? "noindex,follow"
                : "index,follow"
        );

        // Open Graph metadata
        setMeta("property", "og:title", socialTitle);
        setMeta("property", "og:description", socialDescription);
        setMeta("property", "og:image", seo.shareImage || "");
        setMeta(
            "property",
            "og:type",
            isProductPage ? "product" : "website"
        );
        setMeta("property", "og:url", canonicalUrl);
        setMeta("property", "og:site_name", storeName);

        // Canonical URL
        updateHeadElement(
            'link[rel="canonical"]',
            () => {
                const link = document.createElement("link");
                link.rel = "canonical";
                return link;
            },
            "href",
            canonicalUrl,
            touched
        );

        // Favicon: leave the existing favicon untouched when none is set.
        if (seo.favicon?.trim()) {
            updateHeadElement(
                'link[rel="icon"]',
                () => {
                    const link = document.createElement("link");
                    link.rel = "icon";
                    return link;
                },
                "href",
                seo.favicon.trim(),
                touched
            );
        }

        return () => {
            document.title = previousTitle;
            touched.reverse().forEach((undo) => undo());
        };
    }, [config, isProductPage]);
}

function SuspendedStore() {
    return (
        <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
            <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
                <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-orange-50">
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-8 w-8 text-orange-600"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={1.8}
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M12 9v3m0 4h.01M10.3 3.86 1.82 18a2 2 0 0 0 1.7 3h16.96a2 2 0 0 0 1.7-3L13.7 3.86a2 2 0 0 0-3.4 0Z"
                        />
                    </svg>
                </div>

                <h1 className="text-2xl font-bold text-gray-900">
                    Store Temporarily Unavailable
                </h1>

                <p className="mt-3 text-sm leading-6 text-gray-500">
                    This store is currently unavailable. Please check back
                    later or contact the store owner for more information.
                </p>

                <div className="mt-6 rounded-lg bg-gray-50 px-4 py-3">
                    <p className="text-xs text-gray-500">
                        We apologize for the inconvenience.
                    </p>
                </div>
            </div>
        </div>
    );
}

function normalizeStorePageSlug(rawPath = "/") {
    const clean = String(rawPath || "/").split(/[?#]/)[0].trim().toLowerCase();
    if (!clean || clean === "/") return "/";
    return `/${clean.replace(/^\/+|\/+$/g, "")}`;
}

function PublicStore({ domainMode = false }) {
    const params = useParams();
    const { slug, productId } = params;
    const wildcardPath = params["*"] || "";
    const location = useLocation();
    const navigate = useNavigate();
    const hostname = window.location.hostname.toLowerCase();
    const requestKey = domainMode ? hostname : slug;

    const [result, setResult] = useState({
        key: null,
        storeMeta: null,
        config: null,
        notFound: false,
        restricted: false,
        suspended: false,
        error: "",
    });
    const [customerSession, setCustomerSession] = useState({
        storeId: "",
        customer: null,
    });
    const [authModalMode, setAuthModalMode] = useState(null);

    useEffect(() => {
        let cancelled = false;

        const endpoint = domainMode
            ? `/public/domain/resolve?domain=${encodeURIComponent(hostname)}`
            : `/public/${encodeURIComponent(slug)}`;

        apiFetch(endpoint, {
            auth: false,
        })
            .then((res) => {
                if (cancelled) return;

                const loadedStoreId = String(res.data?._id || "");
                const loadedMeta = {
                    storeId: loadedStoreId,
                    slug: res.data?.slug || slug || "",
                    storeName: res.data?.storeName || "Online Store",
                    templateSlug: res.data?.templateId || "default",
                };

                setResult({
                    key: requestKey,
                    storeMeta: loadedMeta,
                    config: configFromDoc(res.data),
                    notFound: false,
                    suspended: false,
                    error: "",
                });

                if (loadedStoreId) {
                    apiFetch(
                        `/store-auth/me?storeId=${encodeURIComponent(loadedStoreId)}`,
                        { auth: false }
                    )
                        .then((meRes) => {
                            if (cancelled) return;
                            setCustomerSession({
                                storeId: loadedStoreId,
                                customer: meRes.customer || null,
                            });
                        })
                        .catch((err) => {
                            if (cancelled) return;
                            if (err?.status === 401) {
                                apiFetch("/store-auth/refresh", {
                                    method: "POST",
                                    auth: false,
                                    body: { storeId: loadedStoreId },
                                })
                                    .then((refreshRes) => {
                                        if (cancelled) return;
                                        setCustomerSession({
                                            storeId: loadedStoreId,
                                            customer: refreshRes.customer || null,
                                        });
                                    })
                                    .catch(() => {
                                        if (cancelled) return;
                                        setCustomerSession({
                                            storeId: loadedStoreId,
                                            customer: null,
                                        });
                                    });
                            } else {
                                setCustomerSession({
                                    storeId: loadedStoreId,
                                    customer: null,
                                });
                            }
                        });
                }
            })
            .catch((err) => {
                if (cancelled) return;

                setResult({
                    key: requestKey,
                    storeMeta: null,
                    config: null,
                    notFound: err.status === 404,
                    restricted: err.code === "SUBSCRIPTION_DOMAIN_RESTRICTED",
                    suspended: err.code === "STORE_SUSPENDED",
                    error: err.message,
                });
            });

        return () => {
            cancelled = true;
        };
    }, [domainMode, hostname, slug, requestKey]);

    const current = result.key === requestKey ? result : null;

    const requestedPageSlug = useMemo(() => {
        if (domainMode) {
            return normalizeStorePageSlug(location.pathname);
        }
        return normalizeStorePageSlug(wildcardPath ? `/${wildcardPath}` : "/");
    }, [domainMode, location.pathname, wildcardPath]);

    const currentConfig = current?.config || null;
    const rawPages = currentConfig?.pages;

    const pages = useMemo(
        () => (Array.isArray(rawPages) ? rawPages : []),
        [rawPages]
    );

    const activePage = useMemo(() => {
        if (!pages.length) return null;
        return (
            pages.find((p) => normalizeStorePageSlug(p.slug) === requestedPageSlug) ||
            pages.find((p) => p.isHomePage) ||
            pages[0]
        );
    }, [pages, requestedPageSlug]);

    const renderedConfig = useMemo(() => {
        if (!currentConfig) return null;
        if (!activePage) return currentConfig;
        return {
            ...currentConfig,
            hero: activePage.content?.hero ?? currentConfig.hero,
            products: activePage.content?.products ?? currentConfig.products,
            about: activePage.content?.about ?? currentConfig.about,
            testimonials: activePage.content?.testimonials ?? currentConfig.testimonials,
            sections: activePage.sections || currentConfig.sections,
            custom: activePage.custom || currentConfig.custom,
            seo: activePage.seo || currentConfig.seo,
        };
    }, [currentConfig, activePage]);

    useSeo(renderedConfig, Boolean(productId));

    if (!current) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-white">
                <span className="h-6 w-6 animate-spin rounded-full border-2 border-gray-300 border-t-transparent" />
            </div>
        );
    }

    if (current.suspended) {
        return <SuspendedStore />;
    }

    if (current.restricted) {
        return (
            <NotFound
                title="Domain not active on this plan"
                text={current.error}
            />
        );
    }

    if (current.notFound) {
        return (
            <NotFound
                title="This store is not available"
                text="It may not be published yet, or the address may have changed."
            />
        );
    }

    if (!current.config) {
        return (
            <NotFound
                title="Something went wrong"
                text={
                    current.error ||
                    "We could not load this store. Please try again later."
                }
            />
        );
    }

    // Product details page
    if (productId) {
        const product = current.config.products?.items?.find(
            (item) => String(item._id) === String(productId)
        );

        return (
            <ProductDetails
                product={product || null}
                storeName={current.config.storeName}
                storeSlug={current.config.slug}
            />
        );
    }

    const activeStoreId = current.storeMeta?.storeId || "";
    const activeCustomer =
        customerSession.storeId === activeStoreId ? customerSession.customer : null;

    const handleCustomerAuthSuccess = (customer) => {
        if (!activeStoreId) return;
        setCustomerSession({
            storeId: activeStoreId,
            customer: customer || null,
        });
    };

    const handleCustomerLogout = async () => {
        if (activeStoreId) {
            try {
                await apiFetch("/store-auth/logout", {
                    method: "POST",
                    auth: false,
                    body: { storeId: activeStoreId },
                });
            } catch {
                // Local state clears cleanly
            }
        }
        setCustomerSession({
            storeId: activeStoreId,
            customer: null,
        });
    };

    const handleStoreClickCapture = (event) => {
        const anchor = event.target.closest?.("a[href]");
        if (!anchor) return;
        const href = anchor.getAttribute("href") || "";
        if (!href) return;

        if (href.startsWith("#")) {
            if (href.length > 1) {
                const target = document.getElementById(href.slice(1));
                if (target) {
                    event.preventDefault();
                    target.scrollIntoView({ behavior: "smooth", block: "start" });
                }
            }
            return;
        }

        if (href.startsWith("/")) {
            const [pathPart, hashPart] = href.split("#");
            const cleanTargetSlug = normalizeStorePageSlug(pathPart);
            const matchedPage = pages.find(
                (p) => normalizeStorePageSlug(p.slug) === cleanTargetSlug
            );

            if (matchedPage) {
                event.preventDefault();
                const destPath = domainMode
                    ? cleanTargetSlug
                    : cleanTargetSlug === "/"
                      ? `/s/${slug}`
                      : `/s/${slug}${cleanTargetSlug}`;
                navigate(hashPart ? `${destPath}#${hashPart}` : destPath);
                if (!hashPart) {
                    window.scrollTo({ top: 0, behavior: "smooth" });
                }
            }
        }
    };

    // Normal storefront
    return (
        <div onClickCapture={handleStoreClickCapture}>
            <WebsiteTemplateRenderer
                templateSlug={current.storeMeta?.templateSlug || current.config?.templateId}
                config={renderedConfig || current.config}
                storeSlug={current.config.slug}
                isLoggedIn={Boolean(activeCustomer)}
                user={activeCustomer}
                onLogout={handleCustomerLogout}
                onOpenAuth={(mode) => setAuthModalMode(mode)}
            />

            {authModalMode && activeStoreId && (
                <StoreAuthModal
                    mode={authModalMode}
                    storeId={activeStoreId}
                    slug={current.storeMeta?.slug || current.config.slug}
                    storeName={current.config.storeName}
                    templateSlug={current.storeMeta?.templateSlug || "default"}
                    customer={activeCustomer}
                    onClose={() => setAuthModalMode(null)}
                    onAuthSuccess={handleCustomerAuthSuccess}
                    onProfileUpdated={(updatedCustomer) =>
                        setCustomerSession((prev) => ({
                            ...prev,
                            customer: updatedCustomer,
                        }))
                    }
                    onLogout={handleCustomerLogout}
                />
            )}
        </div>
    );
}

export default PublicStore;
