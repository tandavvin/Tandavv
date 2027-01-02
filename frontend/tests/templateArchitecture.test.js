import assert from "node:assert/strict";
import process from "node:process";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { createServer } from "vite";

const vite = await createServer({
    server: { middlewareMode: true },
    appType: "custom",
    optimizeDeps: { noDiscovery: true },
});

const load = (path) => vite.ssrLoadModule(path);

let passed = 0;
const results = [];

async function test(name, fn) {
    try {
        await fn();
        passed += 1;
        results.push(`  ok   ${name}`);
    } catch (err) {
        results.push(`  FAIL ${name}\n       ${err?.stack || err?.message || String(err)}`);
        process.exitCode = 1;
    }
}

try {
    const [
        storeConfigMod,
        pageStateMod,
        customSecMod,
        elementCatalogMod,
        editorCompRegMod,
        editorSecRegMod,
        runtimeCompRegMod,
        runtimeSecRegMod,
        templateRegMod,
        componentRendererMod,
        resolvePageMod,
        resolveRouteMod,
        businessProMod,
        websiteRendererMod,
        studioTreeMod,
        studioValidatorMod,
        studioElemRegMod,
        studioContRegMod,
        studioSecRegMod,
        studioPropRegMod,
        studioApiRegMod,
        studioRespMapMod,
        studioPageMgrMod,
        studioCopyMod,
        studioDupMod,
        studioPasteMod,
        studioSecLibMod,
        studioCanvasMathMod,
        studioNavUtilsMod,
        studioLayoutMod,
    ] = await Promise.all([
        load("/src/features/editor/config/storeConfig.js"),
        load("/src/features/editor/state/pageState.js"),
        load("/src/features/editor/config/customSectionsConfig.js"),
        load("/src/features/editor/config/elementCatalog.js"),
        load("/src/features/editor/registry/componentRegistry.js"),
        load("/src/features/editor/registry/sectionRegistry.js"),
        load("/src/features/templates/runtime/registries/componentRegistry.js"),
        load("/src/features/templates/runtime/registries/sectionRegistry.js"),
        load("/src/features/templates/runtime/registries/templateRegistry.js"),
        load("/src/features/templates/runtime/ComponentRenderer.jsx"),
        load("/src/features/templates/runtime/routing/resolveWebsitePage.js"),
        load("/src/features/templates/runtime/routing/resolveWebsiteRoute.js"),
        load("/src/features/templates/definitions/business-pro/index.js"),
        load("/src/features/templates/runtime/WebsiteRenderer.jsx"),
        load("/src/features/admin-template-studio/utils/treeUtils.js"),
        load("/src/features/admin-template-studio/utils/schemaValidator.js"),
        load("/src/features/admin-template-studio/registry/elementRegistry.js"),
        load("/src/features/admin-template-studio/registry/containerRegistry.js"),
        load("/src/features/admin-template-studio/registry/sectionRegistry.js"),
        load("/src/features/admin-template-studio/registry/propertyRegistry.js"),
        load("/src/features/admin-template-studio/api-library/apiRegistryService.js"),
        load("/src/features/admin-template-studio/api-library/responseMapper.js"),
        load("/src/features/admin-template-studio/page-manager/pageManagerService.js"),
        load("/src/features/admin-template-studio/clipboard/copyNode.js"),
        load("/src/features/admin-template-studio/clipboard/duplicateNode.js"),
        load("/src/features/admin-template-studio/clipboard/pasteNode.js"),
        load("/src/features/admin-template-studio/section-library/sectionLibraryService.js"),
        load("/src/features/admin-template-studio/canvas/canvasMath.js"),
        load("/src/features/admin-template-studio/navigator/navigatorUtils.js"),
        load("/src/features/admin-template-studio/utils/layoutEngine.js"),
    ]);

    const { configFromDoc, configToPayload, createPage } = storeConfigMod;
    const { syncPageData, projectPage } = pageStateMod;
    const { makeCustomSection } = customSecMod;
    const { makeElementData } = elementCatalogMod;
    const { ELEMENTS_CATALOG, isRuntimeSupportedEntry } = editorCompRegMod;
    const { PREBUILT_SECTIONS_CATALOG, canUseSection } = editorSecRegMod;
    const { isRenderableElementKind } = runtimeCompRegMod;
    const {
        CORE_SECTION_REGISTRY,
        CUSTOM_SECTION_REGISTRY,
        isRenderableCoreSection,
        isRenderableCustomSection,
        isRenderableHeroVariant,
    } = runtimeSecRegMod;
    const { getTemplate, resolveVersionedTemplateConfig } = templateRegMod;
    const ComponentRenderer = componentRendererMod.default;
    const WebsiteRenderer = websiteRendererMod.default;
    const { resolveWebsitePage, normalizeWebsitePageSlug } = resolvePageMod;
    const { resolveWebsiteRoute } = resolveRouteMod;
    const { businessProManifest, migrateBusinessProConfig } = businessProMod;

    // -------------------------------------------------------------------------
    // 2. Migration compatibility: v1 -> v2 with real customer configs
    // -------------------------------------------------------------------------
    await test("v1 -> v2 migrates legacy single-page customer config without losing styles, custom sections, or content", async () => {
        const legacyCustomerDoc = {
            storeName: "Apex Precision Legal",
            templateId: "business-pro",
            templateVersion: "1.0.0",
            theme: { brand: "rose", font: "playfair", pageBackground: "gray" },
            navbar: {
                logoName: "Apex Legal",
                navLinks: [
                    { name: "Home", href: "/" },
                    { name: "Cases", href: "#products" },
                ],
            },
            hero: {
                variant: "split",
                title: "Corporate Counsel for High-Growth Teams",
                buttonText: "Schedule Consultation",
            },
            sectionsOrder: [
                { id: "navbar", label: "Navbar" },
                { id: "hero", label: "Hero" },
                { id: "faq-1", label: "Client FAQ", type: "faq" },
                { id: "container-1", label: "Custom Stack", type: "container" },
                { id: "footer", label: "Footer" },
            ],
            customSections: {
                "faq-1": {
                    type: "faq",
                    heading: "Legal Retainer FAQ",
                    background: "gray",
                    items: [{ question: "Response SLA?", answer: "Under 4 business hours." }],
                },
                "container-1": {
                    type: "container",
                    layoutMode: "grid-2",
                    styles: { backgroundColor: "#f8fafc", borderRadius: "16px" },
                    elements: [
                        {
                            id: "el-custom-1",
                            kind: "heading",
                            data: { text: "Trusted Since 2014", tag: "h3" },
                            styles: { color: "#1e293b" },
                            layout: { marginBottom: "12px" },
                        },
                    ],
                },
            },
        };

        const normalized = configFromDoc(legacyCustomerDoc);
        normalized.templateVersion = legacyCustomerDoc.templateVersion;
        const tplDef = getTemplate("business-pro");
        const migrated = resolveVersionedTemplateConfig(tplDef, normalized);

        assert.equal(migrated.templateVersion, "2.0.0");
        assert.equal(migrated.storeName, "Apex Precision Legal");
        assert.equal(migrated.theme.brand, "rose");
        assert.equal(migrated.theme.font, "playfair");
        assert.equal(migrated.theme.pageBackground, "gray");
        assert.equal(migrated.navbar.logoName, "Apex Legal");
        assert.equal(migrated.hero.title, "Corporate Counsel for High-Growth Teams");
        assert.equal(migrated.pages.length, 1);
        assert.equal(migrated.pages[0].slug, "/");
        assert.equal(migrated.pages[0].custom["faq-1"].heading, "Legal Retainer FAQ");
        assert.equal(
            migrated.pages[0].custom["container-1"].elements[0].data.text,
            "Trusted Since 2014"
        );
        assert.equal(
            migrated.pages[0].custom["container-1"].styles.backgroundColor,
            "#f8fafc"
        );
    });

    await test("v1.1.0 -> v2 preserves existing multi-page customer config, custom styles, and page content", async () => {
        const customerMultiPageDoc = {
            storeName: "Kiran Architecture",
            templateId: "business-pro",
            templateVersion: "1.1.0",
            theme: { brand: "emerald", font: "manrope" },
            pages: [
                {
                    id: "home",
                    name: "Home",
                    slug: "/",
                    isHomePage: true,
                    sections: [
                        { id: "navbar", label: "Navbar" },
                        { id: "hero", label: "Hero" },
                        { id: "footer", label: "Footer" },
                    ],
                    content: { hero: { title: "Designing Sustainable Cities" } },
                    custom: {},
                },
                {
                    id: "studio",
                    name: "Studio",
                    slug: "/studio",
                    sections: [
                        { id: "navbar", label: "Navbar" },
                        { id: "hero", label: "Hero" },
                        { id: "pricing-1", label: "Packages", type: "pricing" },
                        { id: "footer", label: "Footer" },
                    ],
                    content: { hero: { title: "Our Mumbai Studio" } },
                    custom: {
                        "pricing-1": {
                            type: "pricing",
                            heading: "Architectural Retainers",
                            background: "brand",
                        },
                    },
                },
            ],
        };

        const normalized = configFromDoc(customerMultiPageDoc);
        normalized.templateVersion = customerMultiPageDoc.templateVersion;
        const migrated = migrateBusinessProConfig(normalized, "1.1.0");

        assert.equal(migrated.templateVersion, "2.0.0");
        assert.equal(migrated.pages.length, 2);
        assert.equal(migrated.pages[0].content.hero.title, "Designing Sustainable Cities");
        assert.equal(migrated.pages[1].slug, "/studio");
        assert.equal(migrated.pages[1].custom["pricing-1"].heading, "Architectural Retainers");
        assert.equal(migrated.theme.brand, "emerald");
    });

    // -------------------------------------------------------------------------
    // 3. Registry parity: editor <-> runtime & safe rejection of unsupported items
    // -------------------------------------------------------------------------
    await test("Every editor catalog element & prebuilt section has a valid runtime renderer", async () => {
        assert.equal(ELEMENTS_CATALOG.length, 50);
        assert.ok(PREBUILT_SECTIONS_CATALOG.length > 0);

        for (const el of ELEMENTS_CATALOG) {
            assert.ok(
                isRuntimeSupportedEntry(el),
                `Editor element "${el.id}" is not supported by runtime`
            );

            if (el.actionType === "element") {
                assert.ok(isRenderableElementKind(el.elementKind));
                const data = makeElementData(el.elementKind, el.elementOverrides || {});
                const html = renderToStaticMarkup(
                    React.createElement(
                        MemoryRouter,
                        null,
                        React.createElement(ComponentRenderer, {
                            kind: el.elementKind,
                            data,
                        })
                    )
                );
                assert.ok(
                    html && html.length > 0,
                    `ComponentRenderer returned empty output for element "${el.id}" (${el.elementKind})`
                );
            } else if (el.actionType === "section") {
                assert.ok(isRenderableCustomSection(el.sectionType));
                const Cmp = CUSTOM_SECTION_REGISTRY[el.sectionType];
                assert.equal(typeof Cmp, "function");
                const cfg = makeCustomSection(el.sectionType, el.sectionOverrides || {});
                const html = renderToStaticMarkup(
                    React.createElement(
                        MemoryRouter,
                        null,
                        React.createElement(Cmp, cfg)
                    )
                );
                assert.ok(html.length > 0);
            } else if (el.actionType === "hero_variant") {
                assert.ok(isRenderableHeroVariant(el.variantId));
            } else if (el.actionType === "navbar_preset") {
                assert.ok(isRenderableCoreSection("navbar"));
                assert.ok(CORE_SECTION_REGISTRY.navbar);
            } else if (el.actionType === "core_focus") {
                assert.ok(isRenderableCoreSection(el.sectionId));
                assert.ok(CORE_SECTION_REGISTRY[el.sectionId]);
            }
        }

        for (const sec of PREBUILT_SECTIONS_CATALOG) {
            assert.ok(
                isRuntimeSupportedEntry(sec),
                `Editor section "${sec.id}" is not supported by runtime`
            );
        }
    });

    await test("Unsupported element kinds and invalid section types are rejected safely", async () => {
        assert.equal(isRenderableElementKind("nonexistent-widget"), false);
        assert.equal(
            isRuntimeSupportedEntry({ actionType: "element", elementKind: "nonexistent-widget" }),
            false
        );
        assert.equal(
            isRuntimeSupportedEntry({ actionType: "section", sectionType: "nonexistent-section" }),
            false
        );
        assert.equal(
            isRuntimeSupportedEntry({ actionType: "hero_variant", variantId: "nonexistent-hero" }),
            false
        );
        assert.equal(
            canUseSection("business_growth", {
                requiredPlan: "pro",
                actionType: "section",
                sectionType: "nonexistent-section",
            }),
            false
        );

        const html = renderToStaticMarkup(
            React.createElement(ComponentRenderer, {
                kind: "nonexistent-widget",
                data: { title: "Should not crash" },
            })
        );
        assert.equal(html, "");
    });

    // -------------------------------------------------------------------------
    // 4. Multi-page websites: creation, editing, deletion, navigation, refresh & URL resolution
    // -------------------------------------------------------------------------
    await test("Multi-page creation, editing, page switching, deletion, and save/refresh round-trip work accurately", async () => {
        let cfg = configFromDoc({
            storeName: "Verma Consulting",
            templateId: "business-pro",
            templateVersion: "2.0.0",
        });

        // Create second page (/services)
        const servicesPage = createPage({
            id: "services",
            name: "Services",
            slug: "/services",
        });
        servicesPage.content.hero.title = "Custom Consulting Practice";
        cfg = {
            ...cfg,
            pages: syncPageData(cfg, "home").concat(servicesPage),
        };
        cfg = projectPage(cfg, servicesPage);

        // Edit services page without affecting Home
        const faqCfg = makeCustomSection("faq", { heading: "Services FAQ" });
        cfg = {
            ...cfg,
            hero: { ...cfg.hero, title: "Enterprise Strategy Services" },
            sections: [...cfg.sections, { id: "faq-9", label: "Services FAQ", type: "faq" }],
            custom: { ...cfg.custom, "faq-9": faqCfg },
        };
        cfg = { ...cfg, pages: syncPageData(cfg, "services") };

        // Simulate save while editing /services -> reload on refresh
        const payload = configToPayload(cfg, "services");
        assert.equal(payload.hero.title, cfg.pages[0].content.hero.title); // legacy root stays pinned to Home
        assert.equal(payload.pages.length, 2);

        const reloaded = configFromDoc(JSON.parse(JSON.stringify(payload)));
        assert.equal(reloaded.pages.length, 2);
        assert.equal(reloaded.pages[1].content.hero.title, "Enterprise Strategy Services");
        assert.equal(reloaded.pages[1].custom["faq-9"].heading, "Services FAQ");

        // Delete services page
        const remaining = reloaded.pages.filter((p) => p.id !== "services");
        assert.equal(remaining.length, 1);
        assert.equal(remaining[0].slug, "/");
    });

    await test("Public URL resolution & page navigation work for both /s/:slug and domainMode", async () => {
        const pages = businessProManifest.defaultPages;

        assert.equal(normalizeWebsitePageSlug("/services/?ref=1#top"), "/services");
        assert.equal(resolveWebsitePage(pages, "/pricing").slug, "/pricing");
        assert.equal(resolveWebsitePage(pages, "/unknown-path").slug, "/");

        // Slug path mode (/s/:slug)
        const slugRoute = resolveWebsiteRoute("/services#audit", {
            pages,
            domainMode: false,
            slug: "vanguard",
        });
        assert.equal(slugRoute.type, "page");
        assert.equal(slugRoute.destPath, "/s/vanguard/services#audit");

        const slugHomeRoute = resolveWebsiteRoute("/", {
            pages,
            domainMode: false,
            slug: "vanguard",
        });
        assert.equal(slugHomeRoute.destPath, "/s/vanguard");

        // Subdomain / custom domain mode
        const domainRoute = resolveWebsiteRoute("/about", {
            pages,
            domainMode: true,
            slug: "vanguard",
        });
        assert.equal(domainRoute.destPath, "/about");

        // Hash anchors & external/unmatched routes
        assert.deepEqual(resolveWebsiteRoute("#contact", { pages }), {
            type: "anchor",
            targetId: "contact",
        });
        assert.equal(resolveWebsiteRoute("/missing", { pages, domainMode: true }), null);

        // Render published WebsiteRenderer for /s/:slug/services cleanly
        const html = renderToStaticMarkup(
            React.createElement(
                MemoryRouter,
                null,
                React.createElement(WebsiteRenderer, {
                    templateSlug: "business-pro",
                    config: {
                        storeName: "Vanguard Client",
                        templateId: "business-pro",
                        templateVersion: "2.0.0",
                        pages,
                        hero: pages[1].content.hero,
                        sections: pages[1].sections,
                        custom: pages[1].custom,
                        navbar: businessProManifest.defaultSiteConfig.navbar,
                        footer: businessProManifest.defaultSiteConfig.footer,
                        theme: businessProManifest.theme,
                    },
                    storeSlug: "vanguard",
                })
            )
        );
        assert.ok(html.includes("Vanguard"));
    });

    // -------------------------------------------------------------------------
    // 5. Customer data isolation
    // -------------------------------------------------------------------------
    await test("Template edits or customer mutations never cross-contaminate original template or other customers", async () => {
        const snapshotThemeBrand = businessProManifest.theme.brand;
        const snapshotHomeTitle = businessProManifest.defaultPages[0].content.hero.title;

        const customerA = resolveVersionedTemplateConfig(getTemplate("business-pro"), {
            storeName: "Customer A Studio",
            templateId: "business-pro",
            templateVersion: "1.0.0",
            theme: { brand: "amber", font: "inter" },
            pages: [
                {
                    id: "home",
                    name: "Home",
                    slug: "/",
                    isHomePage: true,
                    sections: [{ id: "hero", label: "Hero" }],
                    content: { hero: { title: "Customer A Custom Headline" } },
                    custom: {},
                },
            ],
        });

        const customerB = resolveVersionedTemplateConfig(getTemplate("business-pro"), {
            storeName: "Customer B Advisory",
            templateId: "business-pro",
            templateVersion: "2.0.0",
            theme: { brand: "indigo" },
            pages: [
                {
                    id: "home",
                    name: "Home",
                    slug: "/",
                    isHomePage: true,
                    sections: [{ id: "hero", label: "Hero" }],
                    content: { hero: { title: "Customer B Exclusive Headline" } },
                    custom: {},
                },
            ],
        });

        // Mutate customerA object deeply
        customerA.theme.brand = "red";
        customerA.pages[0].content.hero.title = "Mutated A";

        assert.equal(businessProManifest.theme.brand, snapshotThemeBrand);
        assert.equal(businessProManifest.defaultPages[0].content.hero.title, snapshotHomeTitle);
        assert.equal(customerB.theme.brand, "indigo");
        assert.equal(customerB.pages[0].content.hero.title, "Customer B Exclusive Headline");

        // Even if the template's defaultPages evolve in future designs, an existing customer's saved pages stay intact
        const evolvedManifest = {
            ...businessProManifest,
            version: "2.1.0",
            defaultPages: [
                {
                    ...businessProManifest.defaultPages[0],
                    content: {
                        ...businessProManifest.defaultPages[0].content,
                        hero: { title: "Brand New 2.1 Template Headline" },
                    },
                },
            ],
        };
        const resolvedExistingCustomerB = resolveVersionedTemplateConfig(evolvedManifest, customerB);
        assert.equal(
            resolvedExistingCustomerB.pages[0].content.hero.title,
            "Customer B Exclusive Headline"
        );
    });

    // -------------------------------------------------------------------------
    // 6. Admin Template Studio hierarchy, registries & validator
    // -------------------------------------------------------------------------
    await test("Admin Template Studio inserts sections, containers & child elements cleanly under Navigator hierarchy", async () => {
        const {
            normalizeStudioConfig,
            buildNavigatorTree,
            insertStudioItem,
            updateStudioNode,
            deleteStudioNode,
            serializeStudioConfig,
        } = studioTreeMod;
        const { validateStudioTemplate } = studioValidatorMod;
        const { STUDIO_ELEMENTS } = studioElemRegMod;
        const { STUDIO_CONTAINERS } = studioContRegMod;
        const { STUDIO_SECTIONS } = studioSecRegMod;

        assert.ok(STUDIO_ELEMENTS.length >= 7);
        assert.ok(STUDIO_CONTAINERS.length >= 5);
        assert.ok(STUDIO_SECTIONS.length >= 7);

        let cfg = normalizeStudioConfig({}, "Studio Site");
        // Insert a Grid Container
        const contRes = insertStudioItem(cfg, {
            category: "containers",
            itemId: "grid",
            pageId: "home",
        });
        cfg = contRes.nextConfig;
        assert.ok(contRes.selectedNodeId.startsWith("section:home:grid-"));

        // Insert a Heading element inside that selected Container
        const elRes = insertStudioItem(cfg, {
            category: "elements",
            itemId: "heading",
            pageId: "home",
            targetNodeId: contRes.selectedNodeId,
        });
        cfg = elRes.nextConfig;
        assert.ok(elRes.selectedNodeId.startsWith("element:home:grid-"));

        // Update element text via updateStudioNode
        cfg = updateStudioNode(cfg, elRes.selectedNodeId, (node) => {
            node.data.text = "Admin Studio Heading";
        });

        const tree = buildNavigatorTree(cfg, "Studio Site");
        const homeNode = tree.children[0];
        const gridNode = homeNode.children.find((c) => c.nodeId === contRes.selectedNodeId);
        assert.equal(gridNode.nodeType, "container");
        assert.equal(gridNode.children.length, 1);
        assert.equal(gridNode.children[0].nodeId, elRes.selectedNodeId);

        const validation = validateStudioTemplate({
            name: "Studio Site",
            category: "Corporate",
            studioConfig: cfg,
        });
        assert.equal(validation.valid, true);

        const serialized = serializeStudioConfig(cfg);
        assert.equal(serialized.pages.length, 1);

        // Delete element safely
        const delRes = deleteStudioNode(cfg, elRes.selectedNodeId);
        const treeAfterDelete = buildNavigatorTree(delRes.nextConfig, "Studio Site");
        const gridAfter = treeAfterDelete.children[0].children.find(
            (c) => c.nodeId === contRes.selectedNodeId
        );
        assert.equal(gridAfter.children.length, 0);
    });

    await test("Admin Template Studio supports cross-container drag-move, dynamic registry schemas, responsive overrides & API binding", async () => {
        const {
            normalizeStudioConfig,
            buildNavigatorTree,
            insertStudioItem,
            moveStudioElement,
            updateStudioNode,
            applyViewportProjection,
            serializeStudioConfig,
        } = studioTreeMod;
        const { getPropertySchemaForNode, setByDotPath } = studioPropRegMod;
        const { getApiSourceById } = studioApiRegMod;
        const { mapResponseToBindings } = studioRespMapMod;

        let cfg = normalizeStudioConfig({}, "Dynamic Studio Test");

        // 1. Add Container A and Container B
        const contA = insertStudioItem(cfg, {
            category: "containers",
            itemId: "row",
            pageId: "home",
        });
        cfg = contA.nextConfig;
        const contASecId = contA.selectedNodeId.split(":")[2];

        const contB = insertStudioItem(cfg, {
            category: "containers",
            itemId: "grid",
            pageId: "home",
        });
        cfg = contB.nextConfig;
        const contBSecId = contB.selectedNodeId.split(":")[2];

        // 2. Insert Button + Heading + Product Grid into Container A
        const btnRes = insertStudioItem(cfg, {
            category: "elements",
            itemId: "button",
            pageId: "home",
            targetNodeId: contA.selectedNodeId,
        });
        cfg = btnRes.nextConfig;
        const btnElId = btnRes.selectedNodeId.split(":")[3];

        const gridWidgetRes = insertStudioItem(cfg, {
            category: "elements",
            itemId: "product-grid",
            pageId: "home",
            targetNodeId: contA.selectedNodeId,
        });
        cfg = gridWidgetRes.nextConfig;
        const gridElId = gridWidgetRes.selectedNodeId.split(":")[3];

        // 3. Dynamic Properties Engine generates distinct registry schemas
        const btnNode = cfg.pages[0].custom[contASecId].elements.find((e) => e.id === btnElId);
        const gridWidgetNode = cfg.pages[0].custom[contASecId].elements.find((e) => e.id === gridElId);

        const btnSchema = getPropertySchemaForNode({ nodeType: "element", data: btnNode });
        const gridSchema = getPropertySchemaForNode({ nodeType: "element", data: gridWidgetNode });
        assert.ok(btnSchema.some((f) => f.path === "data.text"));
        assert.ok(gridSchema.some((f) => f.path === "data.pagination.pageSize"));
        assert.ok(gridSchema.some((f) => f.path === "data.sorting.defaultSort"));
        assert.ok(gridSchema.some((f) => f.path === "data.cardMapping.ctaText"));

        // 4. Update Heading & Product Grid via dot-path and test API binding
        const productsApi = getApiSourceById("store-products");
        const mappedProducts = mapResponseToBindings(productsApi.samplePayload, {
            items: "items",
            price: "items[0].price",
        });
        cfg = updateStudioNode(cfg, gridWidgetRes.selectedNodeId, (node) => {
            setByDotPath(node, "data.title", "API Bound Catalog");
            setByDotPath(node, "data.items", mappedProducts.items);
            setByDotPath(node, "responsive.mobile.fontSize", "14px");
        });

        // 5. Move Button from Container A -> Container B
        const moveRes = moveStudioElement(cfg, {
            pageId: "home",
            fromSectionId: contASecId,
            elementId: btnElId,
            toSectionId: contBSecId,
        });
        cfg = moveRes.nextConfig;
        assert.equal(moveRes.selectedNodeId, `element:home:${contBSecId}:${btnElId}`);
        assert.equal(
            cfg.pages[0].custom[contASecId].elements.some((e) => e.id === btnElId),
            false
        );
        assert.equal(
            cfg.pages[0].custom[contBSecId].elements.some((e) => e.id === btnElId),
            true
        );

        // 6. Responsive viewport projection applies mobile overrides cleanly
        const home = cfg.pages[0];
        const mobileProjected = applyViewportProjection(
            {
                sections: home.sections,
                custom: home.custom,
            },
            "mobile"
        );
        const mobileGridEl = mobileProjected.custom[contASecId].elements.find(
            (e) => e.id === gridElId
        );
        assert.equal(mobileGridEl.styles.fontSize, "14px");

        // 7. Canvas renders the updated live API items & moved Button cleanly
        const renderedHtml = renderToStaticMarkup(
            React.createElement(
                MemoryRouter,
                null,
                React.createElement(WebsiteRenderer, {
                    templateSlug: "business-pro",
                    config: {
                        storeName: "Studio Preview",
                        templateId: "business-pro",
                        templateVersion: "2.0.0",
                        pages: cfg.pages,
                        sections: home.sections,
                        custom: home.custom,
                        navbar: cfg.navbar,
                        footer: cfg.footer,
                        theme: cfg.theme,
                    },
                })
            )
        );
        assert.ok(renderedHtml.includes("API Bound Catalog"));
        assert.ok(renderedHtml.includes("Enterprise Strategy Audit"));
        assert.ok(renderedHtml.includes("Get Started"));

        // 8. Navigator & persistence serialization stay synced with one canonical document
        const navTree = buildNavigatorTree(cfg, "Dynamic Studio Test");
        const navContB = navTree.children[0].children.find((n) => n.sectionId === contBSecId);
        assert.equal(navContB.children.length, 1);
        const serialized = serializeStudioConfig(cfg);
        assert.equal(serialized.customSections[contBSecId].elements[0].id, btnElId);
    });

    await test("Admin Template Studio Page Manager, Clipboard (cross-page copy/paste/duplicate with ID regeneration) & Section Library work cleanly", async () => {
        const { normalizeStudioConfig, insertStudioItem } = studioTreeMod;
        const { validateStudioTemplate } = studioValidatorMod;
        const {
            createPageInStudio,
            renamePageInStudio,
            updatePageSlugInStudio,
            duplicatePageInStudio,
            setHomepageInStudio,
            reorderPageInStudio,
            togglePageNavVisibilityInStudio,
            updatePageSeoInStudio,
            deletePageInStudio,
        } = studioPageMgrMod;
        const { extractCopyPayload } = studioCopyMod;
        const { duplicateStudioNode } = studioDupMod;
        const { pasteStudioPayload } = studioPasteMod;
        const { saveSectionToLibrary, listSavedSections, deleteLibrarySection } = studioSecLibMod;

        let cfg = normalizeStudioConfig({}, "Multi Page Visual Studio");

        // 1. Page Manager lifecycle: Create -> Rename -> Update Slug -> Nav Visibility -> SEO
        const createdAbout = createPageInStudio(cfg, { name: "About Us", slug: "/about" });
        cfg = createdAbout.nextConfig;
        const aboutId = createdAbout.createdPage.id;
        assert.equal(cfg.pages.length, 2);

        cfg = renamePageInStudio(cfg, aboutId, "About Company");
        const slugRes = updatePageSlugInStudio(cfg, aboutId, "/company");
        assert.equal(slugRes.error, "");
        cfg = slugRes.nextConfig;
        cfg = togglePageNavVisibilityInStudio(cfg, aboutId);
        cfg = updatePageSeoInStudio(cfg, aboutId, { title: "About Company SEO" });

        const aboutPage = cfg.pages.find((p) => p.id === aboutId);
        assert.equal(aboutPage.name, "About Company");
        assert.equal(aboutPage.slug, "/company");
        assert.equal(aboutPage.showInNav, false);
        assert.equal(aboutPage.seo.title, "About Company SEO");

        // 2. Duplicate page & verify fresh non-colliding IDs
        const contOnHome = insertStudioItem(cfg, {
            category: "containers",
            itemId: "grid",
            pageId: "home",
        });
        cfg = contOnHome.nextConfig;
        const homeSecId = contOnHome.selectedNodeId.split(":")[2];
        const btnOnHome = insertStudioItem(cfg, {
            category: "elements",
            itemId: "button",
            pageId: "home",
            targetNodeId: contOnHome.selectedNodeId,
        });
        cfg = btnOnHome.nextConfig;

        const dupHomeRes = duplicatePageInStudio(cfg, "home");
        cfg = dupHomeRes.nextConfig;
        assert.equal(cfg.pages.length, 3);
        assert.equal(dupHomeRes.duplicatedPage.isHomePage, false);
        assert.notEqual(dupHomeRes.duplicatedPage.slug, "/");

        // 3. Copy section from Home & paste onto About Company (cross-page with ID regeneration)
        const secClipboard = extractCopyPayload(cfg, `section:home:${homeSecId}`);
        assert.equal(secClipboard.kind, "section");
        const pastedCrossPage = pasteStudioPayload(cfg, secClipboard, {
            targetPageId: aboutId,
            targetNodeId: `page:${aboutId}`,
        });
        cfg = pastedCrossPage.nextConfig;
        assert.ok(pastedCrossPage.selectedNodeId.startsWith(`section:${aboutId}:`));
        const pastedSecId = pastedCrossPage.selectedNodeId.split(":")[2];
        const aboutUpdated = cfg.pages.find((p) => p.id === aboutId);
        assert.equal(aboutUpdated.custom[pastedSecId].elements.length, 1);

        // 4. Duplicate element inside container & verify fresh ID
        const origElId = aboutUpdated.custom[pastedSecId].elements[0].id;
        const dupElRes = duplicateStudioNode(
            cfg,
            `element:${aboutId}:${pastedSecId}:${origElId}`
        );
        cfg = dupElRes.nextConfig;
        const elems = cfg.pages.find((p) => p.id === aboutId).custom[pastedSecId].elements;
        assert.equal(elems.length, 2);
        assert.notEqual(elems[0].id, elems[1].id);

        // 5. Save section to Library & insert cleanly onto page
        const savedEntry = saveSectionToLibrary({
            studioConfig: cfg,
            pageId: "home",
            sectionId: homeSecId,
            name: "Home Grid Pattern",
        });
        assert.ok(savedEntry?.id);
        assert.ok(listSavedSections().some((s) => s.id === savedEntry.id));
        const pastedLib = pasteStudioPayload(cfg, savedEntry.payload, {
            targetPageId: aboutId,
            targetNodeId: `page:${aboutId}`,
        });
        cfg = pastedLib.nextConfig;
        deleteLibrarySection(savedEntry.id);

        // 6. Set another page as Homepage, reorder, delete non-home, and validate
        cfg = setHomepageInStudio(cfg, aboutId);
        assert.equal(cfg.pages[0].id, aboutId);
        assert.equal(cfg.pages[0].isHomePage, true);
        assert.equal(cfg.pages[0].slug, "/");

        cfg = reorderPageInStudio(cfg, dupHomeRes.duplicatedPage.id, "up");
        const delRes = deletePageInStudio(cfg, dupHomeRes.duplicatedPage.id);
        cfg = delRes.nextConfig;

        const validation = validateStudioTemplate({
            name: "Multi Page Visual Studio",
            category: "Corporate",
            studioConfig: cfg,
        });
        assert.equal(validation.valid, true, validation.errors?.join("; "));
    });

    await test("Admin Template Studio Canvas Geometry: Screen-to-Canvas, Zoom-to-Cursor, Smart Guides & Viewport Culling", async () => {
        const {
            screenToCanvas,
            zoomToCursor,
            computeSmartSnapGuides,
            isArtboardInViewport,
        } = studioCanvasMathMod;

        const viewportRect = { left: 288, top: 60, width: 1000, height: 700, right: 1288, bottom: 760 };

        // 1. Screen-to-Canvas conversion
        const coords = screenToCanvas({
            clientX: 488,
            clientY: 260,
            viewportRect,
            panX: 50,
            panY: 40,
            zoom: 0.5,
        });
        assert.equal(coords.viewX, 200);
        assert.equal(coords.viewY, 200);
        assert.equal(coords.canvasX, 300);
        assert.equal(coords.canvasY, 320);

        // 2. Cursor-centered zoom keeps canvas point locked under mouse cursor
        const zoomed = zoomToCursor({
            clientX: 488,
            clientY: 260,
            viewportRect,
            panX: 50,
            panY: 40,
            zoom: 0.5,
            nextZoom: 1.5,
        });
        const after = screenToCanvas({
            clientX: 488,
            clientY: 260,
            viewportRect,
            panX: zoomed.panX,
            panY: zoomed.panY,
            zoom: zoomed.zoom,
        });
        assert.equal(Math.round(after.canvasX), 300);
        assert.equal(Math.round(after.canvasY), 320);

        // 3. Smart Alignment Guides snap within 6px threshold
        const snapRes = computeSmartSnapGuides({
            targetBox: { left: 103, top: 50, width: 200, height: 100, right: 303, bottom: 150 },
            siblingBoxes: [{ left: 100, top: 200, width: 200, height: 100, right: 300, bottom: 300 }],
            threshold: 6,
        });
        assert.equal(snapRes.snappedX, 100);
        assert.ok(snapRes.guides.some((g) => g.axis === "x" && g.pos === 100));

        // 4. Viewport Culling hides far off-screen artboards
        assert.equal(
            isArtboardInViewport({
                artboardRect: { left: 3000, right: 4440, top: 100, bottom: 800 },
                viewportRect,
                margin: 240,
            }),
            false
        );
        assert.equal(
            isArtboardInViewport({
                artboardRect: { left: 400, right: 1100, top: 100, bottom: 800 },
                viewportRect,
                margin: 240,
            }),
            true
        );
    });

    await test("Admin Studio IDE Explorer: tree folders, lock/rename protection, drag drop validation & Section Library rename/duplicate", async () => {
        const {
            normalizeStudioConfig,
            insertStudioItem,
            renameStudioNode,
            toggleLockStudioNode,
            deleteStudioNode,
            reorderStudioSectionDrop,
        } = studioTreeMod;
        const { createPageInStudio, reorderPageByDrop } = studioPageMgrMod;
        const {
            saveSectionToLibrary,
            renameLibrarySection,
            duplicateLibrarySection,
            deleteLibrarySection,
        } = studioSecLibMod;
        const {
            buildExplorerTree,
            flattenVisibleExplorerNodes,
            isValidTreeDrop,
            collectExpandableIds,
        } = studioNavUtilsMod;

        let cfg = normalizeStudioConfig({}, "IDE Store");
        const about = createPageInStudio(cfg, { name: "About", slug: "/about" });
        cfg = about.nextConfig;
        const contRes = insertStudioItem(cfg, {
            category: "containers",
            itemId: "grid",
            pageId: "home",
        });
        cfg = contRes.nextConfig;
        const contSecId = contRes.selectedNodeId.split(":")[2];
        const headingRes = insertStudioItem(cfg, {
            category: "elements",
            itemId: "heading",
            pageId: "home",
            targetNodeId: contRes.selectedNodeId,
        });
        cfg = headingRes.nextConfig;

        // 1. Explorer tree shows Pages folder + Global Components folder directly from canonical doc
        const explorer = buildExplorerTree(cfg, "IDE Store");
        assert.equal(explorer.nodeType, "website");
        assert.equal(explorer.children[0].nodeId, "folder:pages");
        assert.equal(explorer.children[0].children.length, 2);
        assert.equal(explorer.children[1].nodeId, "folder:globals");
        assert.equal(explorer.children[1].children.length, 3);

        // 2. Keyboard flattening returns visible nodes
        const expanded = collectExpandableIds(explorer);
        const flat = flattenVisibleExplorerNodes(explorer, expanded);
        assert.ok(flat.some((n) => n.nodeId === headingRes.selectedNodeId));

        // 3. Rename & Lock protection prevent deleting locked node
        cfg = renameStudioNode(cfg, headingRes.selectedNodeId, "Hero Main Headline");
        const renamedHeading = cfg.pages[0].custom[contSecId].elements[0];
        assert.equal(renamedHeading.label, "Hero Main Headline");

        cfg = toggleLockStudioNode(cfg, headingRes.selectedNodeId);
        const delLocked = deleteStudioNode(cfg, headingRes.selectedNodeId);
        assert.equal(delLocked.nextConfig.pages[0].custom[contSecId].elements.length, 1);

        // Unlock allows clean deletion
        cfg = toggleLockStudioNode(cfg, headingRes.selectedNodeId);
        cfg = deleteStudioNode(cfg, headingRes.selectedNodeId).nextConfig;
        assert.equal(cfg.pages[0].custom[contSecId].elements.length, 0);

        // 4. Circular / self drop validation + section & page drop reorder
        const homeGridNode = explorer.children[0].children[0].children.find(
            (s) => s.sectionId === contSecId
        );
        const navbarNode = explorer.children[0].children[0].children.find(
            (s) => s.sectionId === "navbar"
        );
        assert.equal(
            isValidTreeDrop({
                dragPayload: { moveTreeSection: true, pageId: "home", sectionId: contSecId },
                targetNode: navbarNode,
            }),
            false
        );
        assert.equal(
            isValidTreeDrop({
                dragPayload: { moveTreeSection: true, pageId: "home", sectionId: contSecId },
                targetNode: homeGridNode,
            }),
            false
        );

        const textSecRes = insertStudioItem(cfg, {
            category: "sections",
            itemId: "features",
            pageId: "home",
        });
        cfg = textSecRes.nextConfig;
        const featSecId = textSecRes.selectedNodeId.split(":")[2];
        cfg = reorderStudioSectionDrop(cfg, "home", featSecId, contSecId, "before");
        const orderIds = cfg.pages[0].sections.map((s) => s.id);
        assert.ok(orderIds.indexOf(featSecId) < orderIds.indexOf(contSecId));

        // 5. Reorder pages via drop & rename/duplicate saved section in library
        cfg = reorderPageByDrop(cfg, about.createdPage.id, "home", "before");
        assert.equal(cfg.pages[0].id, about.createdPage.id);

        const saved = saveSectionToLibrary({
            studioConfig: cfg,
            pageId: "home",
            sectionId: featSecId,
            name: "Feature Block",
        });
        const renamedLib = renameLibrarySection(saved.id, "Renamed Feature Block");
        assert.equal(renamedLib.find((i) => i.id === saved.id).name, "Renamed Feature Block");
        const dupLib = duplicateLibrarySection(saved.id);
        assert.ok(dupLib.some((i) => i.name === "Renamed Feature Block Copy"));
        for (const item of dupLib) deleteLibrarySection(item.id);
    });

    await test("Admin Studio Free-Position Visual Layout: independent Navbar children, Flex/Absolute modes & isolated breakpoint inheritance", async () => {
        const {
            normalizeStudioConfig,
            updateStudioNode,
            insertStudioItem,
            applyViewportProjection,
        } = studioTreeMod;
        const { buildExplorerTree } = studioNavUtilsMod;
        const {
            patchNodeLayoutForViewport,
            resolveNodeLayoutForViewport,
        } = studioLayoutMod;

        // 1. Normalized template hydrates independent Navbar child nodes
        let cfg = normalizeStudioConfig(
            { navbar: { logoName: "TANDAVV BRAND", logoImg: "https://example.com/logo.png" } },
            "Navbar Visual Test"
        );
        const navChildren = cfg.navbar.children;
        assert.ok(Array.isArray(navChildren) && navChildren.length >= 5);
        assert.equal(navChildren[0].id, "nav-logo");
        assert.equal(navChildren[1].id, "nav-brand");
        assert.equal(navChildren[2].id, "nav-links");
        assert.ok(Array.isArray(navChildren[2].children) && navChildren[2].children.length >= 3);

        // 2. Explorer tree lists Navbar's Logo, Company Name, Navigation Links -> sub-links, Login, Signup
        const tree = buildExplorerTree(cfg, "Navbar Visual Test");
        const navTreeNode = tree.children[0].children[0].children.find((s) => s.sectionId === "navbar");
        assert.equal(navTreeNode.children[0].label, "Logo Image");
        assert.equal(navTreeNode.children[2].nodeType, "container");
        assert.ok(navTreeNode.children[2].children.length >= 3);

        // 3. Editing Company Name & Nav Link independently syncs back cleanly onto navbar
        cfg = updateStudioNode(cfg, "element:home:navbar:nav-brand", (n) => {
            n.data.text = "ACME STUDIO";
        });
        assert.equal(cfg.navbar.logoName, "ACME STUDIO");

        const firstLinkId = navChildren[2].children[0].id;
        cfg = updateStudioNode(cfg, `element:home:navbar:nav-links:${firstLinkId}`, (l) => {
            l.data.text = "Overview";
            l.data.link = "/overview";
        });
        assert.equal(cfg.navbar.navLinks[0].name, "Overview");
        assert.equal(cfg.navbar.navLinks[0].href, "/overview");

        // 4. Breakpoint-isolated layout: Desktop resize NEVER overwrites explicit Mobile dimensions
        cfg = updateStudioNode(cfg, "element:home:navbar:nav-logo", (logo) => {
            patchNodeLayoutForViewport(logo, "mobile", { width: "28px", height: "28px" });
            patchNodeLayoutForViewport(logo, "desktop", { mode: "absolute", x: 40, y: 14, width: "64px" });
        });
        const logoNode = cfg.navbar.children.find((c) => c.id === "nav-logo");
        assert.equal(resolveNodeLayoutForViewport(logoNode, "desktop").width, "64px");
        assert.equal(resolveNodeLayoutForViewport(logoNode, "tablet").width, "64px"); // inherited from desktop
        assert.equal(resolveNodeLayoutForViewport(logoNode, "mobile").width, "28px"); // preserved mobile override!

        // 5. Switch Container to Absolute free-position & verify live rendering
        const contRes = insertStudioItem(cfg, {
            category: "containers",
            itemId: "container",
            pageId: "home",
        });
        cfg = contRes.nextConfig;
        const btnRes = insertStudioItem(cfg, {
            category: "elements",
            itemId: "button",
            pageId: "home",
            targetNodeId: contRes.selectedNodeId,
        });
        cfg = btnRes.nextConfig;
        cfg = updateStudioNode(cfg, contRes.selectedNodeId, (c) => {
            c.layoutMode = "absolute";
            c.layout = { mode: "absolute", minHeight: "300px" };
        });
        cfg = updateStudioNode(cfg, btnRes.selectedNodeId, (b) => {
            patchNodeLayoutForViewport(b, "desktop", { mode: "absolute", x: 120, y: 88, width: "180px" });
        });

        const home = cfg.pages[0];
        const projected = applyViewportProjection(
            {
                storeName: "Navbar Visual Test",
                templateId: "business-pro",
                navbar: { ...cfg.navbar, layout: { mode: "absolute", minHeight: "84px" } },
                footer: cfg.footer,
                theme: cfg.theme,
                sections: home.sections,
                custom: home.custom,
            },
            "desktop"
        );

        const html = renderToStaticMarkup(
            React.createElement(
                MemoryRouter,
                null,
                React.createElement(WebsiteRenderer, {
                    templateSlug: "business-pro",
                    config: projected,
                    editor: true,
                })
            )
        );
        assert.ok(html.includes("ACME STUDIO"));
        assert.ok(html.includes("Overview"));
        assert.ok(html.includes("left:120px") || html.includes("left: 120px"));
        assert.ok(html.includes("top:88px") || html.includes("top: 88px"));
    });

    console.log(results.join("\n"));
    console.log(`\n${passed}/${results.length} frontend architecture checks passed`);
} finally {
    await vite.close();
}
