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
        sectionStylesMod,
        studioActionRegMod,
        storefrontRuntimeMod,
        studioSaveCoordMod,
        versionDiffMod,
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
        load("/src/features/templates/shared/utils/sectionStyles.js"),
        load("/src/features/admin-template-studio/registry/actionRegistry.js"),
        load("/src/features/templates/runtime/services/storefrontRuntimeService.js"),
        load("/src/features/admin-template-studio/state/studioSaveController.js"),
        load("/src/features/admin-template-studio/utils/versionDiff.js"),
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

    // -------------------------------------------------------------------------
    // 14. Phase 1: 8-Direction Resize, Constraints, Positioning & Parent Safety
    // -------------------------------------------------------------------------
    await test("Admin Studio Phase 1: 8-way resize, aspect/min/max/parent constraints, 5 positioning modes & isolated child resizing", async () => {
        const {
            normalizeStudioConfig,
            insertStudioItem,
            updateStudioNode,
            applyViewportProjection,
        } = studioTreeMod;
        const {
            resolveNodeLayoutForViewport,
            patchNodeLayoutForViewport,
            resolveEffectivePosition,
            getParentNodeId,
            getNodeBreadcrumbTrail,
        } = studioLayoutMod;
        const { computeEightWayResize, computeConstrainedDrag } = studioCanvasMathMod;

        // 1. 8-direction resize verification & constraint enforcement
        const seRes = computeEightWayResize({
            handle: "se",
            startWidth: 200,
            startHeight: 100,
            startX: 40,
            startY: 20,
            deltaX: 60,
            deltaY: 20,
            shiftKey: true, // lock 2:1 aspect ratio (width-dominant)
            snapToGrid: true,
        });
        assert.equal(seRes.width, 260);
        assert.equal(seRes.height, 130); // locked 2:1 aspect

        const seHeightDom = computeEightWayResize({
            handle: "se",
            startWidth: 200,
            startHeight: 100,
            deltaX: 20,
            deltaY: 40,
            shiftKey: true, // height-dominant (+40% height -> width scales to 280)
            snapToGrid: true,
        });
        assert.equal(seHeightDom.width, 280);
        assert.equal(seHeightDom.height, 140);

        const nwRes = computeEightWayResize({
            handle: "nw",
            startWidth: 200,
            startHeight: 100,
            startX: 100,
            startY: 80,
            deltaX: -40,
            deltaY: -20,
            isPositioned: true,
            startLayout: { minWidth: "80px", maxWidth: "260px", minHeight: "40px", maxHeight: "150px" },
            parentBox: { width: 800, height: 600 },
            constrainToParent: true,
        });
        assert.equal(nwRes.width, 240);
        assert.equal(nwRes.height, 120);
        assert.equal(nwRes.x, 60);
        assert.equal(nwRes.y, 60);
        assert.equal(nwRes.patch.left, "60px");
        assert.equal(nwRes.patch.top, "60px");

        // Bounds clamping: max-width & parent bounds
        const maxClamped = computeEightWayResize({
            handle: "e",
            startWidth: 200,
            startHeight: 100,
            deltaX: 500,
            startLayout: { maxWidth: "320px" },
            parentBox: { width: 300, height: 400 },
            constrainToParent: true,
        });
        assert.equal(maxClamped.width, 300);

        const dragged = computeConstrainedDrag({
            startX: 20,
            startY: 20,
            deltaX: 500,
            deltaY: -40,
            elementWidth: 100,
            elementHeight: 40,
            parentBox: { width: 300, height: 200 },
            constrainToParent: true,
        });
        assert.equal(dragged.x, 200);
        assert.equal(dragged.y, 0);

        // 2. Positioning helper modes (static, relative, absolute, sticky, fixed)
        assert.equal(resolveEffectivePosition({ position: "sticky" }), "sticky");
        assert.equal(resolveEffectivePosition({ position: "fixed" }), "fixed");
        assert.equal(resolveEffectivePosition({ position: "relative" }), "relative");
        assert.equal(resolveEffectivePosition({ mode: "absolute" }), "absolute");
        assert.equal(resolveEffectivePosition({}), "static");

        // 3. Resize different element types (image, button, text, container, navbar child) without resizing parent
        let cfg = normalizeStudioConfig(
            { navbar: { logoName: "PhaseOne", logoImg: "https://example.com/logo.png" } },
            "Phase One Template"
        );
        const contRes = insertStudioItem(cfg, {
            category: "containers",
            itemId: "container",
            pageId: "home",
        });
        cfg = contRes.nextConfig;
        const contId = contRes.selectedNodeId;
        const contSecId = contId.split(":")[2];
        cfg = updateStudioNode(cfg, contId, (c) => {
            patchNodeLayoutForViewport(c, "desktop", {
                width: "960px",
                minHeight: "420px",
                position: "relative",
            });
        });

        const imgIns = insertStudioItem(cfg, {
            category: "elements",
            itemId: "image",
            pageId: "home",
            targetNodeId: contId,
        });
        cfg = imgIns.nextConfig;
        const btnIns = insertStudioItem(cfg, {
            category: "elements",
            itemId: "button",
            pageId: "home",
            targetNodeId: contId,
        });
        cfg = btnIns.nextConfig;
        const txtIns = insertStudioItem(cfg, {
            category: "elements",
            itemId: "heading",
            pageId: "home",
            targetNodeId: contId,
        });
        cfg = txtIns.nextConfig;

        // Resize Image, Button, Text & Navbar Logo individually
        cfg = updateStudioNode(cfg, imgIns.selectedNodeId, (el) => {
            patchNodeLayoutForViewport(el, "desktop", {
                position: "relative",
                width: "260px",
                height: "140px",
                top: "12px",
                left: "16px",
                zIndex: 4,
            });
        });
        cfg = updateStudioNode(cfg, btnIns.selectedNodeId, (el) => {
            patchNodeLayoutForViewport(el, "desktop", {
                position: "sticky",
                width: "210px",
                height: "48px",
                top: "10px",
            });
        });
        cfg = updateStudioNode(cfg, txtIns.selectedNodeId, (el) => {
            patchNodeLayoutForViewport(el, "desktop", {
                position: "fixed",
                width: "340px",
                height: "64px",
                right: "24px",
                bottom: "24px",
                zIndex: 30,
            });
        });
        cfg = updateStudioNode(cfg, "element:home:navbar:nav-logo", (el) => {
            patchNodeLayoutForViewport(el, "desktop", {
                width: "56px",
                height: "56px",
            });
        });

        // Confirm parent Container & Navbar dimensions were NOT modified by child resizes
        const containerNode = cfg.pages[0].custom[contSecId];
        assert.equal(resolveNodeLayoutForViewport(containerNode, "desktop").width, "960px");
        assert.equal(resolveNodeLayoutForViewport(containerNode, "desktop").minHeight, "420px");
        assert.equal(resolveNodeLayoutForViewport(cfg.navbar, "desktop").minHeight, "72px");

        // Confirm parent breadcrumb & Select Parent resolution
        assert.equal(getParentNodeId(imgIns.selectedNodeId), contId);
        assert.equal(getParentNodeId("element:home:navbar:nav-links:nav-link-home-1"), "element:home:navbar:nav-links");
        const trail = getNodeBreadcrumbTrail(cfg, "element:home:navbar:nav-links:nav-link-home-1", "PhaseOne Site");
        assert.deepEqual(
            trail.map((t) => t.nodeId),
            [
                "website",
                "page:home",
                "section:home:navbar",
                "element:home:navbar:nav-links",
                "element:home:navbar:nav-links:nav-link-home-1",
            ]
        );

        // Verify live projection & rendering of all resized elements + positioning modes
        const projected = applyViewportProjection(
            {
                storeName: "PhaseOne Site",
                templateId: "business-pro",
                navbar: cfg.navbar,
                footer: cfg.footer,
                theme: cfg.theme,
                sections: cfg.pages[0].sections,
                custom: cfg.pages[0].custom,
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
        assert.ok(html.includes("width:260px") || html.includes("width: 260px"));
        assert.ok(html.includes("height:140px") || html.includes("height: 140px"));
        assert.ok(html.includes("position:sticky") || html.includes("position: sticky"));
        assert.ok(html.includes("position:fixed") || html.includes("position: fixed"));
        assert.ok(html.includes("width:56px") || html.includes("width: 56px"));
    });

    // -------------------------------------------------------------------------
    // 15. Phase 2: Flexbox, Reverse/Wrap, CSS Grid, Spans & Safe Mode Conversions
    // -------------------------------------------------------------------------
    await test("Admin Studio Phase 2: Flexbox, reverse directions, wrap, CSS Grid tracks/spans, safe Flex<->Grid<->Absolute conversions & responsive breakpoints", async () => {
        const {
            normalizeStudioConfig,
            insertStudioItem,
            updateStudioNode,
            applyViewportProjection,
        } = studioTreeMod;
        const {
            convertContainerLayoutMode,
            patchNodeLayoutForViewport,
            resolveNodeLayoutForViewport,
            isSafeGridTrackValue,
        } = studioLayoutMod;
        const { validateStudioTemplate } = studioValidatorMod;

        // 1. Validate safe vs unsafe CSS Grid tracks
        assert.equal(isSafeGridTrackValue("repeat(3, 1fr)"), true);
        assert.equal(isSafeGridTrackValue("repeat(auto-fit, minmax(200px, 1fr))"), true);
        assert.equal(isSafeGridTrackValue("200px 1fr 1fr"), true);
        assert.equal(isSafeGridTrackValue("expression(alert(1))"), false);
        assert.equal(isSafeGridTrackValue("1fr; background:url(javascript:alert(1))"), false);

        let cfg = normalizeStudioConfig({}, "Container Layout Demo");
        const contRes = insertStudioItem(cfg, {
            category: "containers",
            itemId: "flexbox",
            pageId: "home",
        });
        cfg = contRes.nextConfig;
        const contNodeId = contRes.selectedNodeId;
        const contSecId = contNodeId.split(":")[2];

        // Add 3 elements inside container
        const hRes = insertStudioItem(cfg, {
            category: "elements",
            itemId: "heading",
            pageId: "home",
            targetNodeId: contNodeId,
        });
        cfg = hRes.nextConfig;
        const bRes = insertStudioItem(cfg, {
            category: "elements",
            itemId: "button",
            pageId: "home",
            targetNodeId: contNodeId,
        });
        cfg = bRes.nextConfig;
        const pRes = insertStudioItem(cfg, {
            category: "elements",
            itemId: "paragraph",
            pageId: "home",
            targetNodeId: contNodeId,
        });
        cfg = pRes.nextConfig;

        // 2. Flexbox row-reverse + column + wrap + child flexGrow/flexShrink/flexBasis/order/alignSelf
        cfg = updateStudioNode(cfg, contNodeId, (c) => {
            patchNodeLayoutForViewport(c, "desktop", {
                mode: "flex",
                flexDirection: "row-reverse",
                flexWrap: "wrap-reverse",
                justifyContent: "space-evenly",
                alignItems: "baseline",
                alignContent: "space-between",
                rowGap: "18px",
                columnGap: "28px",
            });
            patchNodeLayoutForViewport(c, "mobile", {
                mode: "flex",
                flexDirection: "column-reverse",
            });
        });
        cfg = updateStudioNode(cfg, bRes.selectedNodeId, (el) => {
            patchNodeLayoutForViewport(el, "desktop", {
                flexGrow: 2,
                flexShrink: 0,
                flexBasis: "220px",
                order: 3,
                alignSelf: "flex-end",
            });
        });

        const flexCont = cfg.pages[0].custom[contSecId];
        assert.equal(resolveNodeLayoutForViewport(flexCont, "desktop").flexDirection, "row-reverse");
        assert.equal(resolveNodeLayoutForViewport(flexCont, "mobile").flexDirection, "column-reverse");

        // 3. Flexbox -> CSS Grid conversion preserves all 3 children & child order
        cfg = updateStudioNode(cfg, contNodeId, (c) => {
            convertContainerLayoutMode(c, "grid", { viewport: "desktop" });
            patchNodeLayoutForViewport(c, "desktop", {
                gridTemplateColumns: "200px minmax(200px, 1fr) 1fr",
                gridTemplateRows: "auto auto",
                gridAutoFlow: "dense",
            });
            patchNodeLayoutForViewport(c, "tablet", {
                mode: "grid",
                gridColumns: 2,
                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
            });
            patchNodeLayoutForViewport(c, "mobile", {
                mode: "grid",
                gridColumns: 1,
                gridTemplateColumns: "repeat(1, minmax(0, 1fr))",
            });
        });
        cfg = updateStudioNode(cfg, hRes.selectedNodeId, (el) => {
            patchNodeLayoutForViewport(el, "desktop", {
                gridColumnSpan: 2,
                gridRowSpan: 2,
                justifySelf: "center",
            });
        });

        const gridCont = cfg.pages[0].custom[contSecId];
        assert.equal(gridCont.elements.length, 3);
        assert.equal(gridCont.elements[0].id, hRes.selectedNodeId.split(":")[3]);
        assert.equal(
            resolveNodeLayoutForViewport(gridCont, "tablet").gridTemplateColumns,
            "repeat(2, minmax(0, 1fr))"
        );
        assert.equal(
            resolveNodeLayoutForViewport(gridCont, "desktop").gridTemplateColumns,
            "200px minmax(200px, 1fr) 1fr"
        );

        // 4. CSS Grid -> Absolute conversion keeps children & assigns coordinates
        cfg = updateStudioNode(cfg, contNodeId, (c) => {
            convertContainerLayoutMode(c, "absolute", { viewport: "desktop" });
        });
        const absCont = cfg.pages[0].custom[contSecId];
        assert.equal(absCont.layoutMode, "absolute");
        assert.equal(absCont.elements.length, 3);
        for (const ch of absCont.elements) {
            const cl = resolveNodeLayoutForViewport(ch, "desktop");
            assert.equal(cl.mode, "absolute");
            assert.ok(Number.isFinite(Number(cl.x)));
            assert.ok(Number.isFinite(Number(cl.y)));
        }

        // 5. Absolute -> Flexbox conversion restores flow ordering and keeps child identity
        cfg = updateStudioNode(cfg, contNodeId, (c) => {
            convertContainerLayoutMode(c, "flex", { viewport: "desktop" });
        });
        const backToFlex = cfg.pages[0].custom[contSecId];
        assert.equal(backToFlex.elements.length, 3);
        assert.equal(resolveNodeLayoutForViewport(backToFlex.elements[0], "desktop").position, "static");

        // Switch back to Grid briefly to assert SSR published runtime output (zero editor UI!)
        cfg = updateStudioNode(cfg, contNodeId, (c) => {
            convertContainerLayoutMode(c, "grid", { viewport: "desktop" });
            patchNodeLayoutForViewport(c, "desktop", {
                gridTemplateColumns: "200px minmax(200px, 1fr) 1fr",
                gridAutoFlow: "dense",
            });
        });

        const validation = validateStudioTemplate({
            name: "Container Layout Demo",
            category: "Corporate",
            studioConfig: cfg,
        });
        assert.equal(validation.valid, true, validation.errors.join("; "));

        const pubHtml = renderToStaticMarkup(
            React.createElement(
                MemoryRouter,
                null,
                React.createElement(WebsiteRenderer, {
                    templateSlug: "business-pro",
                    config: {
                        storeName: "Container Layout Demo",
                        templateId: "business-pro",
                        navbar: cfg.navbar,
                        footer: cfg.footer,
                        theme: cfg.theme,
                        sections: cfg.pages[0].sections,
                        custom: cfg.pages[0].custom,
                    },
                    editor: false, // published storefront!
                })
            )
        );
        assert.ok(pubHtml.includes("display:grid") || pubHtml.includes("display: grid"));
        assert.ok(pubHtml.includes("200px minmax(200px, 1fr) 1fr"));
        assert.ok(pubHtml.includes("grid-column:span 2 / span 2") || pubHtml.includes("grid-column: span 2 / span 2"));
        assert.ok(pubHtml.includes("@media (max-width: 1023px)"));
        assert.ok(pubHtml.includes("@media (max-width: 639px)"));
        assert.ok(!pubHtml.includes("Empty Container"));
        assert.ok(!pubHtml.includes("data-studio-overlay"));

        // Verify projected editor canvas at tablet renders 2-col override cleanly
        const projectedTablet = applyViewportProjection(
            {
                storeName: "Container Layout Demo",
                templateId: "business-pro",
                navbar: cfg.navbar,
                footer: cfg.footer,
                theme: cfg.theme,
                sections: cfg.pages[0].sections,
                custom: cfg.pages[0].custom,
            },
            "tablet"
        );
        assert.equal(projectedTablet.custom[contSecId].layout.gridTemplateColumns, "repeat(2, minmax(0, 1fr))");
    });

    // -------------------------------------------------------------------------
    // 16. Phase 2: Nested Containers, Moves, Circular Checks & Multi-Container Navbar
    // -------------------------------------------------------------------------
    await test("Admin Studio Phase 2: Nested containers, element moves, circular/invalid drop prevention & Brand/Nav/Auth Navbar", async () => {
        const {
            normalizeStudioConfig,
            insertStudioItem,
            moveStudioElement,
            deleteStudioNode,
            renameStudioNode,
            updateStudioNode,
            serializeStudioConfig,
        } = studioTreeMod;
        const { buildExplorerTree, isValidTreeDrop } = studioNavUtilsMod;
        const { validateStudioTemplate } = studioValidatorMod;
        const { patchNodeLayoutForViewport } = studioLayoutMod;
        const { regenerateElementTree } = studioDupMod;

        let cfg = normalizeStudioConfig(
            { navbar: { logoName: "TANDAVV", navLinks: [] } },
            "Nested Architecture Site"
        );

        // Build complete Navbar hierarchy with 3 nested containers:
        // Navbar -> Brand Container (Logo + Company Name), Nav Container (Links), Auth Container (Login + Signup)
        cfg.navbar.children = []; // compose visually from containers

        const brandBox = insertStudioItem(cfg, {
            category: "containers",
            itemId: "flexbox",
            pageId: "home",
            targetNodeId: "section:home:navbar",
        });
        cfg = brandBox.nextConfig;
        cfg = renameStudioNode(cfg, brandBox.selectedNodeId, "Brand Container");

        const logoIns = insertStudioItem(cfg, {
            category: "elements",
            itemId: "image",
            pageId: "home",
            targetNodeId: brandBox.selectedNodeId,
        });
        cfg = logoIns.nextConfig;
        const companyIns = insertStudioItem(cfg, {
            category: "elements",
            itemId: "heading",
            pageId: "home",
            targetNodeId: brandBox.selectedNodeId,
        });
        cfg = companyIns.nextConfig;
        cfg = updateStudioNode(cfg, companyIns.selectedNodeId, (el) => {
            el.role = "nav-brand";
            el.data.text = "ACME CORP";
        });

        const navBox = insertStudioItem(cfg, {
            category: "containers",
            itemId: "flexbox",
            pageId: "home",
            targetNodeId: "section:home:navbar",
        });
        cfg = navBox.nextConfig;
        cfg = renameStudioNode(cfg, navBox.selectedNodeId, "Navigation Container");
        for (const label of ["Home", "About", "Services", "Contact"]) {
            const lnk = insertStudioItem(cfg, {
                category: "elements",
                itemId: "button",
                pageId: "home",
                targetNodeId: navBox.selectedNodeId,
            });
            cfg = lnk.nextConfig;
            cfg = updateStudioNode(cfg, lnk.selectedNodeId, (el) => {
                el.kind = "text_link";
                el.role = "nav-link";
                el.label = `${label} Link`;
                el.data = { text: label, link: `/${label.toLowerCase()}` };
            });
        }

        const authBox = insertStudioItem(cfg, {
            category: "containers",
            itemId: "flexbox",
            pageId: "home",
            targetNodeId: "section:home:navbar",
        });
        cfg = authBox.nextConfig;
        cfg = renameStudioNode(cfg, authBox.selectedNodeId, "Authentication Container");
        const loginIns = insertStudioItem(cfg, {
            category: "elements",
            itemId: "button",
            pageId: "home",
            targetNodeId: authBox.selectedNodeId,
        });
        cfg = loginIns.nextConfig;
        cfg = updateStudioNode(cfg, loginIns.selectedNodeId, (el) => {
            el.data.text = "Login";
        });
        const signupIns = insertStudioItem(cfg, {
            category: "elements",
            itemId: "button",
            pageId: "home",
            targetNodeId: authBox.selectedNodeId,
        });
        cfg = signupIns.nextConfig;
        cfg = updateStudioNode(cfg, signupIns.selectedNodeId, (el) => {
            el.data.text = "Sign Up";
        });

        // Build nested containers on Home page (Outer Container -> Inner Container -> Child Button)
        const outerCont = insertStudioItem(cfg, {
            category: "containers",
            itemId: "container",
            pageId: "home",
        });
        cfg = outerCont.nextConfig;
        const innerContA = insertStudioItem(cfg, {
            category: "containers",
            itemId: "flexbox",
            pageId: "home",
            targetNodeId: outerCont.selectedNodeId,
        });
        cfg = innerContA.nextConfig;
        const innerContB = insertStudioItem(cfg, {
            category: "containers",
            itemId: "grid",
            pageId: "home",
            targetNodeId: outerCont.selectedNodeId,
        });
        cfg = innerContB.nextConfig;
        cfg = updateStudioNode(cfg, innerContB.selectedNodeId, (c) => {
            patchNodeLayoutForViewport(c, "desktop", {
                mode: "grid",
                gridTemplateColumns: "repeat(2, 1fr)",
            });
        });

        const deepBtn = insertStudioItem(cfg, {
            category: "elements",
            itemId: "button",
            pageId: "home",
            targetNodeId: innerContA.selectedNodeId,
        });
        cfg = deepBtn.nextConfig;
        const deepBtnId = deepBtn.selectedNodeId.split(":").slice(-1)[0];

        // Move element from innerContA -> innerContB while preserving ID
        const movedRes = moveStudioElement(cfg, {
            pageId: "home",
            fromContainerPath: innerContA.selectedNodeId.split(":").slice(2).join(":"),
            elementId: deepBtnId,
            toContainerPath: innerContB.selectedNodeId.split(":").slice(2).join(":"),
        });
        cfg = movedRes.nextConfig;
        assert.ok(movedRes.selectedNodeId.includes(innerContB.selectedNodeId.split(":")[3]));
        assert.ok(movedRes.selectedNodeId.endsWith(`:${deepBtnId}`));

        // Circular hierarchy prevention: moving outerCont's child container inside itself MUST be rejected
        const innerAId = innerContA.selectedNodeId.split(":")[3];
        const innerAPath = innerContA.selectedNodeId.split(":").slice(2).join(":");
        const circCheck = moveStudioElement(cfg, {
            pageId: "home",
            fromContainerPath: outerCont.selectedNodeId.split(":")[2],
            elementId: innerAId,
            toContainerPath: innerAPath,
        });
        assert.equal(circCheck.selectedNodeId, null);

        // Explorer drag guard must also reject dropping container inside itself or locked node
        const tree = buildExplorerTree(cfg, "Nested Architecture Site");
        const navContainerTree = tree.children[0].children[0].children[0];
        assert.equal(navContainerTree.children.length, 3); // Brand, Nav, Auth containers
        assert.equal(
            isValidTreeDrop({
                dragPayload: {
                    moveExistingChild: true,
                    fromSectionId: outerCont.selectedNodeId.split(":")[2],
                    fromContainerPath: outerCont.selectedNodeId.split(":")[2],
                    elementId: innerAId,
                },
                targetNode: {
                    nodeId: innerContA.selectedNodeId,
                    nodeType: "container",
                    sectionId: outerCont.selectedNodeId.split(":")[2],
                    locked: false,
                },
            }),
            false
        );

        // Delete a child container & check fresh ID regeneration on subtree clone
        const clonedCont = regenerateElementTree(
            cfg.pages[0].custom[outerCont.selectedNodeId.split(":")[2]].elements[1],
            new Set(["dup-guard"])
        );
        assert.notEqual(clonedCont.id, innerContB.selectedNodeId.split(":")[3]);
        assert.equal(clonedCont.elements[0].id !== deepBtnId, true);

        const delInnerA = deleteStudioNode(cfg, innerContA.selectedNodeId);
        cfg = delInnerA.nextConfig;
        assert.equal(delInnerA.fallbackNodeId, outerCont.selectedNodeId);

        // Save/serialize & reopen + render multi-container Navbar in published runtime
        const savedPayload = serializeStudioConfig(cfg);
        const reopened = normalizeStudioConfig(savedPayload, "Nested Architecture Site");
        assert.equal(validateStudioTemplate({
            name: "Nested Architecture Site",
            category: "Corporate",
            studioConfig: reopened,
        }).valid, true);

        const navHtml = renderToStaticMarkup(
            React.createElement(
                MemoryRouter,
                null,
                React.createElement(WebsiteRenderer, {
                    templateSlug: "business-pro",
                    config: savedPayload,
                    editor: false,
                })
            )
        );
        assert.ok(navHtml.includes("ACME CORP"));
        assert.ok(navHtml.includes("Services"));
        assert.ok(navHtml.includes("Login"));
        assert.ok(navHtml.includes("Sign Up"));
    });

    // -------------------------------------------------------------------------
    // 17. Phase 3: Visual Style Compiler, Gradients, Borders, Shadows, Spacing & Safety
    // -------------------------------------------------------------------------
    await test("Admin Studio Phase 3: Style compilers, RGBA/gradient/shadow validation, per-corner radius, box-model spacing & unsafe CSS rejection", async () => {
        const {
            isSafeColorValue,
            isSafeBackgroundValue,
            isValidFontWeight,
            buildGradientCss,
            buildBoxShadowCss,
            buildTextShadowCss,
            buildInlineStyle,
            buildNodeInteractionCss,
        } = sectionStylesMod;
        const { getNodeStyleCapabilities } = studioPropRegMod;
        const { validateStudioTemplate } = studioValidatorMod;
        const { normalizeStudioConfig } = studioTreeMod;

        // 1. Font-weight & color/RGBA/gradient validation
        assert.equal(isValidFontWeight("100"), true);
        assert.equal(isValidFontWeight("700"), true);
        assert.equal(isValidFontWeight("900"), true);
        assert.equal(isValidFontWeight("550"), false);

        assert.equal(isSafeColorValue("#EA580C"), true);
        assert.equal(isSafeColorValue("rgba(234, 88, 12, 0.85)"), true);
        assert.equal(isSafeColorValue("transparent"), true);
        assert.equal(isSafeColorValue("javascript:alert(1)"), false);

        const grad = buildGradientCss({
            enabled: true,
            type: "linear",
            angle: 135,
            stops: [
                { color: "#EA580C", position: 0 },
                { color: "#171717", position: 100 },
            ],
        });
        assert.equal(grad, "linear-gradient(135deg, #EA580C 0%, #171717 100%)");
        assert.equal(isSafeBackgroundValue(grad), true);
        assert.equal(isSafeBackgroundValue("expression(alert(1))"), false);
        assert.equal(
            buildBoxShadowCss({ enabled: true, x: 0, y: 8, blur: 20, spread: 2, color: "rgba(0,0,0,0.2)", inset: true }),
            "inset 0px 8px 20px 2px rgba(0,0,0,0.2)"
        );
        assert.equal(
            buildTextShadowCss({ enabled: true, x: 1, y: 2, blur: 4, color: "rgba(0,0,0,0.3)" }),
            "1px 2px 4px rgba(0,0,0,0.3)"
        );

        // 2. Per-side borders, per-corner border radius, shadows, transforms, spacing
        const compiled = buildInlineStyle({
            styles: {
                fontFamily: "'Inter', sans-serif",
                fontSize: "18px",
                fontWeight: "600",
                fontStyle: "italic",
                lineHeight: "1.5",
                letterSpacing: "0.02em",
                wordSpacing: "2px",
                textDecoration: "underline",
                textTransform: "uppercase",
                color: "rgba(15, 23, 42, 0.9)",
                gradient: {
                    enabled: true,
                    type: "linear",
                    angle: 135,
                    stops: [
                        { color: "#EA580C", position: 0 },
                        { color: "#171717", position: 100 },
                    ],
                },
                backgroundImageUrl: "https://example.com/bg.jpg",
                backgroundSize: "cover",
                backgroundPosition: "center",
                backgroundRepeat: "no-repeat",
                borderStyle: "solid",
                borderWidth: { top: "1px", right: "2px", bottom: "1px", left: "2px" },
                borderColor: { top: "#EA580C", right: "#171717", bottom: "#EA580C", left: "#171717" },
                borderRadius: { topLeft: "12px", topRight: "16px", bottomRight: "12px", bottomLeft: "4px" },
                boxShadow: { enabled: true, x: 0, y: 8, blur: 24, spread: 0, color: "rgba(0,0,0,0.2)", inset: true },
                textShadow: { enabled: true, x: 0, y: 2, blur: 4, color: "rgba(0,0,0,0.3)" },
                opacity: "0.95",
                rotate: 4,
                scale: 1.05,
                translateX: "6px",
                skewX: 2,
                cursor: "pointer",
            },
            layout: {
                paddingTop: "12px",
                paddingRight: "20px",
                paddingBottom: "12px",
                paddingLeft: "20px",
                marginTop: "8px",
            },
        });
        assert.equal(compiled.fontStyle, "italic");
        assert.equal(compiled.letterSpacing, "0.02em");
        assert.equal(compiled.wordSpacing, "2px");
        assert.equal(compiled.borderTopLeftRadius, "12px");
        assert.equal(compiled.borderTopRightRadius, "16px");
        assert.equal(compiled.borderBottomLeftRadius, "4px");
        assert.equal(compiled.borderTopWidth, "1px");
        assert.equal(compiled.borderRightWidth, "2px");
        assert.equal(compiled.borderTopColor, "#EA580C");
        assert.ok(compiled.boxShadow.startsWith("inset "));
        assert.ok(compiled.textShadow.includes("2px 4px"));
        assert.ok(compiled.transform.includes("rotate(4deg)"));
        assert.ok(compiled.transform.includes("scale(1.05)"));
        assert.ok(compiled.backgroundImage.includes("linear-gradient(135deg, #EA580C 0%, #171717 100%)"));
        assert.ok(compiled.backgroundImage.includes("https://example.com/bg.jpg"));
        assert.equal(compiled.paddingRight, "20px");
        assert.equal(compiled.marginTop, "8px");

        // 3. Registry capabilities hide typography for Image & show for Text/Button
        assert.equal(getNodeStyleCapabilities({ nodeType: "element", data: { kind: "image" } }).typography, false);
        assert.equal(getNodeStyleCapabilities({ nodeType: "element", data: { kind: "image" } }).mediaAppearance, true);
        assert.equal(getNodeStyleCapabilities({ nodeType: "element", data: { kind: "button" } }).typography, true);
        assert.equal(getNodeStyleCapabilities({ nodeType: "container", data: { type: "container" } }).background, true);

        // 4. Interaction states compiler & unsafe CSS validator rejection
        const btnStateCss = buildNodeInteractionCss('[data-style-node="cont-1:btn-1"]', {
            states: {
                hover: { backgroundColor: "#EA580C", color: "#FFFFFF" },
                focus: { outline: "2px solid #EA580C" },
                active: { scale: 0.98 },
                disabled: { opacity: "0.5", cursor: "not-allowed" },
            },
        });
        assert.ok(btnStateCss.includes(":hover"));
        assert.ok(btnStateCss.includes("background-color: #EA580C !important"));
        assert.ok(btnStateCss.includes("background-image: none !important"));
        assert.ok(btnStateCss.includes(":focus"));
        assert.ok(btnStateCss.includes(":focus-visible"));
        assert.ok(btnStateCss.includes("transform: scale(0.98) !important"));
        assert.ok(btnStateCss.includes(":disabled"));

        // Validator blocks unsafe style injection while preserving valid BusinessPro config
        const badCfg = normalizeStudioConfig({}, "Unsafe Test");
        badCfg.navbar.styles = { color: "javascript:alert(1)", fontWeight: "450" };
        const badRes = validateStudioTemplate({
            name: "Unsafe Test",
            category: "Corporate",
            studioConfig: badCfg,
        });
        assert.equal(badRes.valid, false);
        assert.ok(badRes.errors.length >= 2);
    });

    // -------------------------------------------------------------------------
    // 18. Phase 3: Navbar Full Styling, Button/Link States, Responsive Inheritance & Runtime
    // -------------------------------------------------------------------------
    await test("Admin Studio Phase 3: Full visual styling serialization, responsive style inheritance & published runtime output", async () => {
        const {
            normalizeStudioConfig,
            insertStudioItem,
            updateStudioNode,
            applyViewportProjection,
            serializeStudioConfig,
        } = studioTreeMod;
        const {
            patchNodeStylesForViewport,
            resolveNodeStylesForViewport,
            patchNodeLayoutForViewport,
        } = studioLayoutMod;
        const { validateStudioTemplate } = studioValidatorMod;

        let cfg = normalizeStudioConfig(
            { navbar: { logoName: "TANDAVV STUDIO", logoImg: "https://example.com/logo.png" } },
            "Phase 3 Styled Brand"
        );

        // Style Navbar Brand typography, NavLink hover color, Login Button default+hover+focus+icon
        cfg = updateStudioNode(cfg, "section:home:navbar", (nav) => {
            patchNodeStylesForViewport(nav, "desktop", {
                backgroundColor: "rgba(255, 255, 255, 0.96)",
                borderBottomWidth: "1px",
                boxShadow: buildShadowMock(),
            });
        });
        function buildShadowMock() {
            return { enabled: true, x: 0, y: 4, blur: 16, spread: 0, color: "rgba(0,0,0,0.08)" };
        }

        cfg = updateStudioNode(cfg, "element:home:navbar:nav-brand", (brand) => {
            patchNodeStylesForViewport(brand, "desktop", {
                fontSize: "22px",
                fontWeight: "800",
                letterSpacing: "0.06em",
                color: "#171717",
            });
            patchNodeStylesForViewport(brand, "mobile", {
                fontSize: "16px",
                color: "#EA580C",
            });
        });

        cfg = updateStudioNode(cfg, "element:home:navbar:nav-links:nav-link-home-1", (lnk) => {
            patchNodeStylesForViewport(lnk, "desktop", {
                color: "#404040",
                states: {
                    hover: { color: "#EA580C" },
                    active: { color: "#9A3412" },
                },
            });
        });

        cfg = updateStudioNode(cfg, "element:home:navbar:nav-login", (login) => {
            patchNodeStylesForViewport(login, "desktop", {
                backgroundColor: "transparent",
                color: "#EA580C",
                borderWidth: "1px",
                borderStyle: "solid",
                borderColor: "#EA580C",
                borderRadius: { topLeft: "8px", topRight: "8px", bottomRight: "8px", bottomLeft: "8px" },
                states: {
                    hover: { backgroundColor: "#EA580C", color: "#FFFFFF" },
                    focus: { outline: "2px solid #EA580C" },
                    active: { scale: 0.97 },
                    disabled: { opacity: "0.45", cursor: "not-allowed" },
                },
            });
            login.data.icon = "star";
            login.data.iconPosition = "left";
        });

        // Container + Button element with icon & gradient on Home page
        const contRes = insertStudioItem(cfg, {
            category: "containers",
            itemId: "flexbox",
            pageId: "home",
        });
        cfg = contRes.nextConfig;
        cfg = updateStudioNode(cfg, contRes.selectedNodeId, (c) => {
            patchNodeStylesForViewport(c, "desktop", {
                gradient: {
                    enabled: true,
                    type: "linear",
                    angle: 135,
                    stops: [
                        { color: "#FFF7ED", position: 0 },
                        { color: "#FFFFFF", position: 100 },
                    ],
                },
                borderRadius: { topLeft: "20px", topRight: "20px", bottomRight: "20px", bottomLeft: "20px" },
            });
        });
        const btnRes = insertStudioItem(cfg, {
            category: "elements",
            itemId: "button",
            pageId: "home",
            targetNodeId: contRes.selectedNodeId,
        });
        cfg = btnRes.nextConfig;
        cfg = updateStudioNode(cfg, btnRes.selectedNodeId, (b) => {
            b.data.text = "Launch Now";
            b.data.icon = "bolt";
            b.data.iconPosition = "right";
            patchNodeLayoutForViewport(b, "desktop", { paddingTop: "10px", paddingBottom: "10px" });
            patchNodeStylesForViewport(b, "desktop", {
                color: "#FFFFFF",
                gradient: {
                    enabled: true,
                    type: "linear",
                    angle: 90,
                    stops: [
                        { color: "#EA580C", position: 0 },
                        { color: "#171717", position: 100 },
                    ],
                },
                states: {
                    hover: { opacity: "0.9", scale: 1.02 },
                },
            });
            patchNodeStylesForViewport(b, "mobile", { fontSize: "13px" });
        });

        // Verify mobile override didn't mutate desktop brand styling
        const brandDesktop = resolveNodeStylesForViewport(
            cfg.navbar.children.find((c) => c.id === "nav-brand"),
            "desktop"
        );
        const brandMobile = resolveNodeStylesForViewport(
            cfg.navbar.children.find((c) => c.id === "nav-brand"),
            "mobile"
        );
        assert.equal(brandDesktop.fontSize, "22px");
        assert.equal(brandDesktop.color, "#171717");
        assert.equal(brandMobile.fontSize, "16px");
        assert.equal(brandMobile.color, "#EA580C");

        // Save/reopen round-trip & validate
        const saved = serializeStudioConfig(cfg);
        const reopened = normalizeStudioConfig(saved, "Phase 3 Styled Brand");
        assert.equal(
            validateStudioTemplate({
                name: "Phase 3 Styled Brand",
                category: "Corporate",
                studioConfig: reopened,
            }).valid,
            true
        );

        // Published runtime SSR rendering includes typography, gradients, states & mobile CSS
        const pubHtml = renderToStaticMarkup(
            React.createElement(
                MemoryRouter,
                null,
                React.createElement(WebsiteRenderer, {
                    templateSlug: "business-pro",
                    config: saved,
                    editor: false,
                })
            )
        );
        assert.ok(pubHtml.includes("TANDAVV STUDIO"));
        assert.ok(pubHtml.includes("Launch Now"));
        assert.ok(pubHtml.includes("linear-gradient(90deg, #EA580C 0%, #171717 100%)"));
        assert.ok(pubHtml.includes("letter-spacing:0.06em") || pubHtml.includes("letter-spacing: 0.06em"));
        assert.ok(pubHtml.includes('data-style-node="navbar:nav-login"'));
        assert.ok(pubHtml.includes('[data-style-node="navbar:nav-login"]:hover'));
        assert.ok(pubHtml.includes('[data-style-node="navbar:nav-login"]:focus'));
        assert.ok(pubHtml.includes('[data-style-node="navbar:nav-login"]:active'));
        assert.ok(pubHtml.includes('[data-style-node="navbar:nav-login"]:disabled'));
        assert.ok(pubHtml.includes("background-color: #EA580C !important"));
        assert.ok(pubHtml.includes("cursor: not-allowed !important"));
        assert.ok(pubHtml.includes("@media (max-width: 639px)"));
        assert.ok(pubHtml.includes("font-size: 16px !important"));

        // Confirm Studio mobile projection matches mobile overrides cleanly
        const mobileProjection = applyViewportProjection(
            {
                storeName: "Phase 3 Styled Brand",
                templateId: "business-pro",
                navbar: reopened.navbar,
                footer: reopened.footer,
                theme: reopened.theme,
                sections: reopened.pages[0].sections,
                custom: reopened.pages[0].custom,
            },
            "mobile"
        );
        const mobileBrand = mobileProjection.navbar.children.find((c) => c.id === "nav-brand");
        assert.equal(mobileBrand.styles.fontSize, "16px");
    });

    await test("Phase 4 API Registry, Safe Response Mapping, Collection Repeater Pagination/Filtering, Actions & Tenant Cart Isolation", async () => {
        const {
            STUDIO_API_CATEGORIES,
            STUDIO_API_SOURCES,
            getApiSourceById,
            validateApiBindingConfig,
        } = studioApiRegMod;
        const {
            isValidBindingPath,
            getByPath,
            resolveBindingTemplate,
            mapResponseToBindings,
            resolveCollectionFromResponse,
        } = studioRespMapMod;
        const { validateActionConfig, normalizeActionType } = studioActionRegMod;
        const {
            executeApiSource,
            addItemToStoreCart,
            updateStoreCartItemQuantity,
            removeStoreCartItem,
            readStoreCart,
            computeCartSummary,
            executeStudioAction,
        } = storefrontRuntimeMod;

        // 1. Categorized API registry check & aliases
        assert.ok(STUDIO_API_CATEGORIES.includes("Products"));
        assert.ok(STUDIO_API_CATEGORIES.includes("Authentication"));
        assert.ok(STUDIO_API_CATEGORIES.includes("Cart"));
        assert.ok(STUDIO_API_SOURCES.length >= 10);
        assert.equal(getApiSourceById("products.list").id, "store-products");
        assert.equal(getApiSourceById("auth.login").endpoint, "/api/store-auth/login");

        // 2. Security: reject prototype pollution, eval, restricted credential params, unknown APIs
        assert.equal(isValidBindingPath("__proto__.admin"), false);
        assert.equal(isValidBindingPath("constructor.prototype"), false);
        assert.equal(isValidBindingPath("images[0].url"), true);
        assert.equal(
            validateApiBindingConfig({ sourceId: "unknown.evil.api" }).valid,
            false
        );
        assert.equal(
            validateApiBindingConfig({
                sourceId: "store-products",
                params: { apiSecret: "xyz" },
            }).valid,
            false
        );
        assert.equal(
            validateApiBindingConfig({
                sourceId: "store-products",
                bindings: { text: "eval(alert(1))" },
            }).valid,
            false
        );

        // 3. Action security & validation
        assert.equal(normalizeActionType("addToCart"), "add_to_cart");
        assert.equal(
            validateActionConfig({ type: "external", target: "javascript:alert(1)" }).valid,
            false
        );
        assert.equal(
            validateActionConfig({ type: "hack_eval", target: "foo" }).valid,
            false
        );
        assert.equal(
            validateActionConfig({
                type: "add_to_cart",
                config: { productId: "{{item._id}}", quantity: 2 },
            }).valid,
            true
        );

        // 4. Nested response mapping & array indexing
        const sampleProd = {
            _id: "p-90",
            name: "Modular Desk",
            price: "₹12,500",
            images: [{ url: "https://cdn.example.com/desk.jpg" }],
        };
        assert.equal(getByPath(sampleProd, "images[0].url"), "https://cdn.example.com/desk.jpg");
        assert.equal(
            resolveBindingTemplate("/product/{{item._id}}", { item: sampleProd }),
            "/product/p-90"
        );
        const mapped = mapResponseToBindings(sampleProd, {
            title: "name",
            image: "images[0].url",
            productId: "_id",
        });
        assert.equal(mapped.title, "Modular Desk");
        assert.equal(mapped.image, "https://cdn.example.com/desk.jpg");
        assert.equal(mapped.productId, "p-90");

        // 5. Repeater collection filter/search/sort/pagination & empty result handling
        const mockRes = await executeApiSource("store-products", {
            mode: "mock",
            params: { category: "Advisory", sort: "price_asc", limit: 1, page: 1 },
        });
        assert.equal(mockRes.items.length, 1);
        assert.equal(mockRes.total, 2);
        assert.equal(mockRes.totalPages, 2);
        assert.equal(mockRes.items[0].name, "Brand Systems Kit");

        const emptyCol = resolveCollectionFromResponse(
            { items: [] },
            { dataPath: "items", limit: 4 }
        );
        assert.equal(emptyCol.items.length, 0);
        assert.equal(emptyCol.totalPages, 1);

        // 6. Tenant-isolated cart session + declarative add_to_cart action execution
        addItemToStoreCart("tenant-alpha", sampleProd, 2);
        addItemToStoreCart("tenant-beta", { _id: "p-1", name: "Chair", price: "₹500" }, 1);
        assert.equal(readStoreCart("tenant-alpha").length, 1);
        assert.equal(readStoreCart("tenant-beta").length, 1);
        assert.equal(computeCartSummary(readStoreCart("tenant-alpha")).subtotal, 25000);

        updateStoreCartItemQuantity("tenant-alpha", "p-90", 1, false);
        assert.equal(computeCartSummary(readStoreCart("tenant-alpha")).count, 3);

        const actionRes = await executeStudioAction(
            {
                type: "add_to_cart",
                config: { productId: "{{item._id}}", quantity: 1, feedbackText: "Saved to bag" },
            },
            { item: { _id: "p-91", name: "Lamp", price: "₹1,000" }, storeSlug: "tenant-alpha" }
        );
        assert.equal(actionRes.ok, true);
        assert.equal(actionRes.cartCount, 4);

        removeStoreCartItem("tenant-alpha", "p-90");
        removeStoreCartItem("tenant-alpha", "p-91");
        removeStoreCartItem("tenant-beta", "p-1");
        assert.equal(readStoreCart("tenant-alpha").length, 0);
    });

    await test("Phase 4 Dynamic Repeater Containers, Interactive Widgets, Preview States, Schema Validation & Published Runtime SSR Parity", async () => {
        const {
            normalizeStudioConfig,
            insertStudioItem,
            updateStudioNode,
            serializeStudioConfig,
        } = studioTreeMod;
        const { validateStudioTemplate } = studioValidatorMod;

        let cfg = normalizeStudioConfig({}, "Dynamic Storefront Studio");

        // 1. Add Repeater Grid Container bound to store-products
        const repRes = insertStudioItem(cfg, {
            category: "containers",
            itemId: "grid",
            pageId: "home",
        });
        cfg = repRes.nextConfig;
        const repSecId = repRes.selectedNodeId.split(":")[2];

        cfg = updateStudioNode(cfg, repRes.selectedNodeId, (c) => {
            c.dataSource = {
                sourceId: "store-products",
                method: "GET",
                dataPath: "items",
                params: { limit: 3, sort: "price_asc" },
                collection: { enabled: true, emptyMessage: "No products listed." },
                previewState: "auto",
                states: {
                    loadingText: "Fetching catalog...",
                    emptyText: "No catalog products yet.",
                    errorText: "Catalog service error.",
                    unauthorizedText: "Customer sign-in required.",
                },
            };
        });

        // Add child elements with {{item.*}} bindings inside the repeater
        const titleEl = insertStudioItem(cfg, {
            category: "elements",
            itemId: "heading",
            pageId: "home",
            targetNodeId: repRes.selectedNodeId,
        });
        cfg = titleEl.nextConfig;
        cfg = updateStudioNode(cfg, titleEl.selectedNodeId, (h) => {
            h.data.text = "{{item.name}}";
            h.data.subtitle = "{{item.price}}";
        });

        const btnEl = insertStudioItem(cfg, {
            category: "elements",
            itemId: "button",
            pageId: "home",
            targetNodeId: repRes.selectedNodeId,
        });
        cfg = btnEl.nextConfig;
        cfg = updateStudioNode(cfg, btnEl.selectedNodeId, (b) => {
            b.data.text = "Buy {{item.name}}";
            b.action = {
                type: "add_to_cart",
                config: { productId: "{{item._id}}", quantity: 1, feedbackText: "Added!" },
            };
        });

        // 2. Add Functional Widgets: Product Grid, Search, Cart, Customer Login, Contact Form
        const pgRes = insertStudioItem(cfg, {
            category: "elements",
            itemId: "product-grid",
            pageId: "home",
        });
        cfg = pgRes.nextConfig;
        cfg = updateStudioNode(cfg, pgRes.selectedNodeId, (el) => {
            el.dataSource = {
                sourceId: "store-products",
                method: "GET",
                dataPath: "items",
                params: { limit: 2 },
            };
        });

        const searchRes = insertStudioItem(cfg, {
            category: "elements",
            itemId: "product-search",
            pageId: "home",
        });
        cfg = searchRes.nextConfig;

        const cartRes = insertStudioItem(cfg, {
            category: "elements",
            itemId: "shopping-cart",
            pageId: "home",
        });
        cfg = cartRes.nextConfig;

        const loginRes = insertStudioItem(cfg, {
            category: "elements",
            itemId: "store-login",
            pageId: "home",
        });
        cfg = loginRes.nextConfig;

        const contactRes = insertStudioItem(cfg, {
            category: "elements",
            itemId: "contact-form",
            pageId: "home",
        });
        cfg = contactRes.nextConfig;

        // 3. Validate clean configuration passes schemaValidator
        assert.equal(
            validateStudioTemplate({
                name: "Dynamic Storefront Studio",
                category: "Retail",
                studioConfig: cfg,
            }).valid,
            true
        );

        // Reject invalid unsafe action if injected into node
        const unsafeCfg = structuredClone(cfg);
        unsafeCfg.pages[0].custom[repSecId].elements[1].action = {
            type: "external",
            target: "javascript:alert(9)",
        };
        assert.equal(
            validateStudioTemplate({
                name: "Dynamic Storefront Studio",
                category: "Retail",
                studioConfig: unsafeCfg,
            }).valid,
            false
        );

        // 4. Studio preview states render accurately (loading / empty / error / unauthorized)
        for (const st of ["loading", "empty", "error", "unauthorized"]) {
            const stCfg = structuredClone(cfg);
            stCfg.pages[0].custom[repSecId].dataSource.previewState = st;
            const stHtml = renderToStaticMarkup(
                React.createElement(
                    MemoryRouter,
                    null,
                    React.createElement(WebsiteRenderer, {
                        templateSlug: "business-pro",
                        config: {
                            ...stCfg,
                            sections: stCfg.pages[0].sections,
                            custom: stCfg.pages[0].custom,
                        },
                        editor: true,
                    })
                )
            );
            assert.ok(
                stHtml.includes(`data-studio-state="${st}"`),
                `Expected previewState "${st}" to render data-studio-state="${st}"`
            );
        }

        // 5. Save/reopen round trip & live Published Runtime rendering against tenant products
        const saved = serializeStudioConfig(cfg);
        const reopened = normalizeStudioConfig(saved, "Dynamic Storefront Studio");
        assert.equal(
            reopened.pages[0].custom[repSecId].dataSource.collection.enabled,
            true
        );

        const publishedHtml = renderToStaticMarkup(
            React.createElement(
                MemoryRouter,
                null,
                React.createElement(WebsiteRenderer, {
                    templateSlug: "business-pro",
                    storeSlug: "acme-live",
                    config: {
                        ...saved,
                        _id: "store-acme-01",
                        slug: "acme-live",
                        products: {
                            heading: "Catalog",
                            items: [
                                {
                                    _id: "live-1",
                                    name: "Live Titanium Watch",
                                    price: "₹9,999",
                                    category: "Watches",
                                },
                                {
                                    _id: "live-2",
                                    name: "Live Carbon Strap",
                                    price: "₹1,299",
                                    category: "Accessories",
                                },
                            ],
                        },
                    },
                    editor: false,
                })
            )
        );
        assert.ok(publishedHtml.includes('data-repeater="true"'));
        assert.ok(publishedHtml.includes("Live Titanium Watch"));
        assert.ok(publishedHtml.includes("Buy Live Titanium Watch"));
        assert.ok(publishedHtml.includes("Live Carbon Strap"));
        assert.equal(publishedHtml.includes("{{item.name}}"), false);
        assert.ok(publishedHtml.includes('data-action-type="add_to_cart"'));
        assert.ok(publishedHtml.includes("Customer Sign In"));
        assert.ok(publishedHtml.includes("Send Us a Message"));
    });

    await test("Phase 5 Save Coordinator protects newer edits during slow async saves, queues rapid saves & retains local state on failure", async () => {
        const { StudioSaveCoordinator } = studioSaveCoordMod;
        const coord = new StudioSaveCoordinator({ draftRevision: 1, debounceMs: 50 });

        let localText = "First Edit";
        coord.markEdited();

        let releaseSlowSave;
        const slowPromise = coord.executeSave({
            isAutosave: true,
            getPayload: () => ({ text: localText }),
            saveFn: () =>
                new Promise((resolve) => {
                    releaseSlowSave = () => resolve({ draftRevision: 2 });
                }),
        });

        // While slow save #1 is in flight, user makes a newer edit!
        localText = "Newer User Edit";
        coord.markEdited();
        const queuedRes = await coord.executeSave({
            isAutosave: false,
            getPayload: () => ({ text: localText }),
            saveFn: async () => ({ draftRevision: 3 }),
        });
        assert.equal(queuedRes.queued, true);

        // Complete slow save #1: sequence guard detects newer edit & triggers queued save #2 -> final rev 3!
        releaseSlowSave();
        const slowOut = await slowPromise;
        assert.equal(slowOut.dirty, true);
        assert.equal(coord.draftRevision, 3);
        assert.equal(coord.state, "saved");

        // Failure case keeps local edits & exposes Retry cleanly without discarding state
        localText = "Unsaved Edits Preserved";
        coord.markEdited();
        const failOut = await coord.executeSave({
            isAutosave: false,
            getPayload: () => ({ text: localText }),
            saveFn: async () => {
                throw new Error("Network timeout");
            },
        });
        assert.equal(failOut.ok, false);
        assert.equal(failOut.dirty, true);
        assert.equal(coord.state, "failed");
        assert.equal(localText, "Unsaved Edits Preserved");
    });

    await test("Phase 5 Pre-Publish Validation (Errors vs Warnings + Component Targets), Version Diffing & BusinessPro Compatibility", async () => {
        const { normalizeStudioConfig, insertStudioItem, updateStudioNode } = studioTreeMod;
        const { validateStudioTemplate } = studioValidatorMod;
        const { createPageInStudio } = studioPageMgrMod;
        const { compareTemplateConfigs } = versionDiffMod;

        let cfg = normalizeStudioConfig({}, "Phase 5 Governance");
        const v1Snapshot = JSON.parse(JSON.stringify(cfg));

        // 1. Add empty-src Image (warning) and valid page without SEO title (warning)
        const secRes = insertStudioItem(cfg, {
            category: "containers",
            itemId: "flexbox",
            pageId: "home",
        });
        cfg = secRes.nextConfig;
        const imgRes = insertStudioItem(cfg, {
            category: "elements",
            itemId: "image",
            pageId: "home",
            targetNodeId: secRes.selectedNodeId,
        });
        cfg = imgRes.nextConfig;
        cfg = updateStudioNode(cfg, imgRes.selectedNodeId, (img) => {
            img.data.src = "";
        });

        const warnReport = validateStudioTemplate({
            name: "Phase 5 Governance",
            category: "Corporate",
            description: "",
            thumbnail: "",
            studioConfig: cfg,
        });
        assert.equal(warnReport.valid, true);
        assert.ok(warnReport.warnings.length >= 2);
        const imgWarn = warnReport.issues.find((i) => i.nodeId === imgRes.selectedNodeId);
        assert.ok(imgWarn && imgWarn.severity === "warning");

        // 2. Inject blocking API error & unsupported schema version -> blocks publish cleanly
        cfg = updateStudioNode(cfg, imgRes.selectedNodeId, (img) => {
            img.action = { type: "submit_api", target: "" };
        });
        const badSchemaCfg = { ...cfg, templateVersion: "99.0.0" };
        const blockReport = validateStudioTemplate({
            name: "Phase 5 Governance",
            category: "Corporate",
            studioConfig: badSchemaCfg,
        });
        assert.equal(blockReport.valid, false);
        assert.ok(blockReport.errors.some((m) => m.includes("Unsupported template schema version")));
        assert.ok(blockReport.issues.some((i) => i.severity === "error" && i.nodeId === imgRes.selectedNodeId));

        // 3. Version diff accurately compares older snapshot vs modified draft
        const aboutPage = createPageInStudio(cfg, { name: "Pricing", slug: "/pricing" });
        cfg = aboutPage.nextConfig;
        const diff = compareTemplateConfigs(v1Snapshot, cfg);
        assert.equal(diff.hasChanges, true);
        assert.equal(diff.pagesAdded.length, 1);
        assert.equal(diff.pagesAdded[0].slug, "/pricing");
        assert.equal(diff.pagesModified.length, 1);

        // 4. Confirm BusinessPro seed template passes v2 runtime rendering untouched
        const { businessProConfig } = businessProMod;
        const bpHtml = renderToStaticMarkup(
            React.createElement(
                MemoryRouter,
                null,
                React.createElement(WebsiteRenderer, {
                    templateSlug: "business-pro",
                    config: businessProConfig,
                    editor: false,
                })
            )
        );
        assert.ok(bpHtml.length > 500);
    });

    console.log(results.join("\n"));
    console.log(`\n${passed}/${results.length} frontend architecture checks passed`);
} finally {
    await vite.close();
}
