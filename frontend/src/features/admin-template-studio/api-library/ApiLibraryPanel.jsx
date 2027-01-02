// src/features/admin-template-studio/api-library/ApiLibraryPanel.jsx
//
// Visual Data Binding & Allowlisted API Library UI for Admin Template Studio.
// Supports categorized API inspection, query parameters, nested field mappings,
// collection repeater controls, mock/live response testing, and state previews.

import { useMemo, useState } from "react";
import {
    AlertCircle,
    CheckCircle2,
    Database,
    Eye,
    Layers,
    Link2,
    Play,
    RefreshCw,
    Shield,
    X,
} from "lucide-react";
import {
    STUDIO_API_CATEGORIES,
    STUDIO_API_SOURCES,
    getApiSourceById,
    validateApiBindingConfig,
} from "./apiRegistryService";
import {
    getByPath,
    isValidBindingPath,
    mapResponseToBindings,
    resolveCollectionFromResponse,
} from "./responseMapper";
import { executeApiSource } from "../../templates/runtime/services/storefrontRuntimeService";

const inputCls =
    "w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-[#EA580C]";
const labelCls = "mb-1 block text-[11px] font-semibold text-slate-600";

const PREVIEW_STATES = [
    { id: "auto", label: "Auto (Data Driven)" },
    { id: "loading", label: "Loading" },
    { id: "empty", label: "Empty" },
    { id: "error", label: "Error" },
    { id: "unauthorized", label: "Unauthorized" },
    { id: "disabled", label: "Disabled" },
];

const DEFAULT_FIELDS_BY_NODE = {
    container: ["title", "subtitle", "image", "price", "badge", "link"],
    heading: ["text"],
    paragraph: ["text"],
    badge: ["text"],
    image: ["src", "alt"],
    button: ["text", "link", "productId"],
    text_link: ["text", "link"],
    card: ["title", "description", "image", "badge", "price"],
    default: ["items", "title", "subtitle", "price", "image", "description", "productId"],
};

export default function ApiLibraryPanel({
    nodeInfo = null,
    dataSource = null,
    onChangeDataSource,
    onApplyMappedPreview,
    defaultSlug = "",
}) {
    const [selectedCategory, setSelectedCategory] = useState("All");
    const [testSlug, setTestSlug] = useState(defaultSlug || "");
    const [testMode, setTestMode] = useState("mock");
    const [testLoading, setTestLoading] = useState(false);
    const [testResult, setTestResult] = useState(null);
    const [customTargetKey, setCustomTargetKey] = useState("");
    const [showDocs, setShowDocs] = useState(false);

    const activeSource = dataSource?.sourceId
        ? getApiSourceById(dataSource.sourceId)
        : null;
    const bindings = useMemo(
        () => (dataSource?.bindings && typeof dataSource.bindings === "object" ? dataSource.bindings : {}),
        [dataSource]
    );
    const params = useMemo(
        () => (dataSource?.params && typeof dataSource.params === "object" ? dataSource.params : {}),
        [dataSource]
    );
    const collectionCfg = useMemo(
        () =>
            dataSource?.collection && typeof dataSource.collection === "object"
                ? dataSource.collection
                : { enabled: false, emptyMessage: "No items match your selection." },
        [dataSource]
    );
    const stateLabels = useMemo(
        () => (dataSource?.states && typeof dataSource.states === "object" ? dataSource.states : {}),
        [dataSource]
    );

    const filteredSources = useMemo(() => {
        if (selectedCategory === "All") return STUDIO_API_SOURCES;
        return STUDIO_API_SOURCES.filter((s) => s.category === selectedCategory);
    }, [selectedCategory]);

    const validation = useMemo(
        () => validateApiBindingConfig(dataSource),
        [dataSource]
    );

    const elementKind = nodeInfo?.data?.kind || nodeInfo?.nodeType || "default";
    const targetKeys = useMemo(() => {
        const defaults =
            DEFAULT_FIELDS_BY_NODE[elementKind] || DEFAULT_FIELDS_BY_NODE.default;
        const merged = new Set([...defaults, ...Object.keys(bindings)]);
        return Array.from(merged);
    }, [elementKind, bindings]);

    const commitPatch = (updater) => {
        const base =
            dataSource && typeof dataSource === "object"
                ? {
                      ...dataSource,
                      params: { ...(dataSource.params || {}) },
                      bindings: { ...(dataSource.bindings || {}) },
                      collection: { ...(dataSource.collection || {}) },
                      states: { ...(dataSource.states || {}) },
                  }
                : {
                      sourceId: activeSource?.id || "",
                      params: {},
                      bindings: {},
                      collection: { enabled: false },
                      states: {},
                  };
        const next = updater(base);
        onChangeDataSource?.(next);
    };

    const handleSelectSource = (nextId) => {
        setTestResult(null);
        if (!nextId) {
            onChangeDataSource?.(null);
            return;
        }
        const spec = getApiSourceById(nextId);
        onChangeDataSource?.({
            sourceId: spec?.id || nextId,
            method: spec?.method || "GET",
            dataPath: spec?.defaultDataPath ?? "",
            params: {
                limit: spec?.capabilities?.pagination ? 6 : undefined,
                sort: spec?.capabilities?.sorting ? "default" : undefined,
            },
            bindings: { ...(spec?.defaultMapping || {}) },
            collection: {
                enabled: nodeInfo?.nodeType === "container" && Boolean(spec?.defaultDataPath),
                emptyMessage: "No items available right now.",
            },
            previewState: "auto",
            states: {
                loadingText: "Loading content...",
                emptyText: "No records found.",
                errorText: "Unable to load data right now.",
                unauthorizedText: "Please sign in to access this content.",
            },
        });
    };

    const activePayload = testResult?.payload ?? activeSource?.samplePayload ?? null;
    const effectiveDataPath =
        dataSource?.dataPath !== undefined ? dataSource.dataPath : activeSource?.defaultDataPath || "";

    const previewCollection = useMemo(() => {
        if (!activePayload || !effectiveDataPath) return null;
        return resolveCollectionFromResponse(activePayload, {
            dataPath: effectiveDataPath,
            category: params.category,
            search: params.search,
            sort: params.sort,
            page: params.page || 1,
            limit: params.limit || 6,
        });
    }, [activePayload, effectiveDataPath, params]);

    const previewMapped = useMemo(() => {
        if (!activePayload) return {};
        if (previewCollection?.items?.length > 0 && !effectiveDataPath.startsWith("items")) {
            return mapResponseToBindings(
                { ...activePayload, item: previewCollection.items[0] },
                bindings
            );
        }
        return mapResponseToBindings(activePayload, bindings);
    }, [activePayload, bindings, previewCollection, effectiveDataPath]);

    const handleRunTest = async (modeOverride) => {
        if (!activeSource) return;
        const runMode = modeOverride || testMode;
        setTestMode(runMode);
        setTestLoading(true);
        try {
            const payload = await executeApiSource(activeSource.id, {
                slug: testSlug.trim(),
                params,
                mode: runMode,
            });
            setTestResult({ ok: true, payload, source: runMode });
        } catch (err) {
            setTestResult({ ok: false, error: err?.message || "API test failed", source: runMode });
        } finally {
            setTestLoading(false);
        }
    };

    return (
        <div className="space-y-4">
            {/* CATEGORY FILTER */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800">
                        <Database size={13} className="text-[#EA580C]" />
                        Allowlisted API Library
                    </span>
                    {activeSource && (
                        <button
                            type="button"
                            onClick={() => {
                                setTestResult(null);
                                onChangeDataSource?.(null);
                            }}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-600 hover:underline"
                        >
                            <X size={12} />
                            Disconnect
                        </button>
                    )}
                </div>

                <div className="mt-2.5 flex flex-wrap gap-1">
                    {STUDIO_API_CATEGORIES.map((cat) => (
                        <button
                            key={cat}
                            type="button"
                            onClick={() => setSelectedCategory(cat)}
                            className={`rounded-md px-2 py-0.5 text-[10px] font-semibold transition ${
                                selectedCategory === cat
                                    ? "bg-[#EA580C] text-white"
                                    : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"
                            }`}
                        >
                            {cat}
                        </button>
                    ))}
                </div>

                <select
                    value={activeSource?.id || ""}
                    onChange={(e) => handleSelectSource(e.target.value)}
                    className="mt-2.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800 outline-none focus:border-[#EA580C]"
                >
                    <option value="">Static content (No API bound)</option>
                    {filteredSources.map((src) => (
                        <option key={src.id} value={src.id}>
                            [{src.method}] {src.name} — {src.category}
                        </option>
                    ))}
                </select>
            </div>

            {!validation.valid && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-2.5 text-[11px] text-red-700">
                    <p className="flex items-center gap-1 font-bold">
                        <AlertCircle size={12} />
                        Binding Validation Issue
                    </p>
                    <ul className="mt-1 list-disc space-y-0.5 pl-4">
                        {validation.errors.map((err, idx) => (
                            <li key={idx}>{err}</li>
                        ))}
                    </ul>
                </div>
            )}

            {activeSource && (
                <>
                    {/* API DOCUMENTATION CARD */}
                    <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3">
                        <div className="flex items-start justify-between gap-2">
                            <div className="flex min-w-0 items-start gap-2">
                                <Link2 size={13} className="mt-0.5 shrink-0 text-[#EA580C]" />
                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                        <span className="rounded bg-orange-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#EA580C]">
                                            {activeSource.method}
                                        </span>
                                        <p className="truncate font-mono text-[11px] font-semibold text-slate-900">
                                            {activeSource.endpoint}
                                        </p>
                                    </div>
                                    <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                                        {activeSource.description}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2">
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500">
                                <Shield size={11} className="text-slate-400" />
                                Auth: {activeSource.authRequired}
                            </span>
                            <button
                                type="button"
                                onClick={() => setShowDocs((v) => !v)}
                                className="text-[11px] font-semibold text-[#EA580C] hover:underline"
                            >
                                {showDocs ? "Hide API Schema" : "Inspect API Docs"}
                            </button>
                        </div>

                        {showDocs && (
                            <div className="space-y-1.5 rounded-lg bg-slate-50 p-2.5 text-[10px] text-slate-700">
                                <p>
                                    <strong>Live Backend Support:</strong>{" "}
                                    {activeSource.liveSupported
                                        ? "Verified Express route"
                                        : "Storefront local session adapter"}
                                </p>
                                {activeSource.queryParams?.length > 0 && (
                                    <p>
                                        <strong>Query Params:</strong>{" "}
                                        {activeSource.queryParams.map((p) => p.name).join(", ")}
                                    </p>
                                )}
                                <p>
                                    <strong>Response Shape:</strong>{" "}
                                    <code className="text-slate-900">
                                        {JSON.stringify(activeSource.responseSchema)}
                                    </code>
                                </p>
                            </div>
                        )}
                    </div>

                    {/* REQUEST PARAMS & DATA PATH */}
                    <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Query & Response Path
                        </p>

                        <div>
                            <label className={labelCls}>Response Array / Object Path (`dataPath`)</label>
                            <input
                                type="text"
                                value={dataSource?.dataPath ?? activeSource.defaultDataPath ?? ""}
                                onChange={(e) => {
                                    const val = e.target.value;
                                    commitPatch((d) => ({ ...d, dataPath: val }));
                                }}
                                placeholder="e.g. items or products.items"
                                className={inputCls}
                            />
                            {dataSource?.dataPath && !isValidBindingPath(dataSource.dataPath) && (
                                <p className="mt-1 text-[10px] text-red-600">
                                    Unsafe or invalid dot-notation path.
                                </p>
                            )}
                        </div>

                        {(activeSource.capabilities?.pagination ||
                            activeSource.capabilities?.filtering ||
                            activeSource.capabilities?.sorting ||
                            activeSource.capabilities?.search) && (
                            <div className="grid grid-cols-2 gap-2">
                                {activeSource.capabilities?.filtering && (
                                    <div>
                                        <label className={labelCls}>Category Filter</label>
                                        <input
                                            type="text"
                                            value={params.category || ""}
                                            onChange={(e) =>
                                                commitPatch((d) => ({
                                                    ...d,
                                                    params: { ...d.params, category: e.target.value },
                                                }))
                                            }
                                            placeholder="All or category"
                                            className={inputCls}
                                        />
                                    </div>
                                )}
                                {activeSource.capabilities?.search && (
                                    <div>
                                        <label className={labelCls}>Search Query</label>
                                        <input
                                            type="text"
                                            value={params.search || ""}
                                            onChange={(e) =>
                                                commitPatch((d) => ({
                                                    ...d,
                                                    params: { ...d.params, search: e.target.value },
                                                }))
                                            }
                                            placeholder="Keyword..."
                                            className={inputCls}
                                        />
                                    </div>
                                )}
                                {activeSource.capabilities?.sorting && (
                                    <div>
                                        <label className={labelCls}>Sort Order</label>
                                        <select
                                            value={params.sort || "default"}
                                            onChange={(e) =>
                                                commitPatch((d) => ({
                                                    ...d,
                                                    params: { ...d.params, sort: e.target.value },
                                                }))
                                            }
                                            className={inputCls}
                                        >
                                            <option value="default">Default</option>
                                            <option value="price_asc">Price: Low to High</option>
                                            <option value="price_desc">Price: High to Low</option>
                                            <option value="name_asc">Name: A to Z</option>
                                        </select>
                                    </div>
                                )}
                                {activeSource.capabilities?.pagination && (
                                    <div>
                                        <label className={labelCls}>Items Limit</label>
                                        <input
                                            type="number"
                                            min={1}
                                            max={48}
                                            value={params.limit ?? 6}
                                            onChange={(e) =>
                                                commitPatch((d) => ({
                                                    ...d,
                                                    params: {
                                                        ...d.params,
                                                        limit: Math.max(1, Number(e.target.value) || 6),
                                                    },
                                                }))
                                            }
                                            className={inputCls}
                                        />
                                    </div>
                                )}
                            </div>
                        )}

                        {activeSource.id === "products.detail" && (
                            <div>
                                <label className={labelCls}>Product ID or `{"{{item._id}}"}`</label>
                                <input
                                    type="text"
                                    value={params.productId || ""}
                                    onChange={(e) =>
                                        commitPatch((d) => ({
                                            ...d,
                                            params: { ...d.params, productId: e.target.value },
                                        }))
                                    }
                                    placeholder="prod-1 or {{item._id}}"
                                    className={inputCls}
                                />
                            </div>
                        )}
                    </div>

                    {/* REPEATER / COLLECTION MODE */}
                    {nodeInfo?.nodeType === "container" && (
                        <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3">
                            <div className="flex items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800">
                                    <Layers size={13} className="text-[#EA580C]" />
                                    Dynamic Repeater Mode
                                </span>
                                <input
                                    type="checkbox"
                                    checked={Boolean(collectionCfg.enabled)}
                                    onChange={(e) =>
                                        commitPatch((d) => ({
                                            ...d,
                                            collection: {
                                                ...d.collection,
                                                enabled: e.target.checked,
                                            },
                                        }))
                                    }
                                    className="h-4 w-4 accent-[#EA580C]"
                                />
                            </div>
                            <p className="text-[11px] text-slate-500">
                                Repeat this container&apos;s child layout once per record in{" "}
                                <code className="text-slate-700">
                                    {effectiveDataPath || "items"}
                                </code>
                                . Use <code className="text-slate-700">{"{{item.name}}"}</code> or{" "}
                                <code className="text-slate-700">{"{{item.images[0].url}}"}</code> inside child elements.
                            </p>
                        </div>
                    )}

                    {/* FIELD MAPPING TABLE */}
                    <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Visual Field Mapping
                        </p>
                        {targetKeys.map((propKey) => {
                            const currentExpr = bindings[propKey] || "";
                            return (
                                <div key={propKey} className="space-y-1">
                                    <div className="grid grid-cols-5 items-center gap-1.5">
                                        <span className="col-span-2 truncate text-[11px] font-semibold text-slate-700">
                                            {propKey}
                                        </span>
                                        <select
                                            value={
                                                activeSource.sampleFields.includes(currentExpr)
                                                    ? currentExpr
                                                    : "__custom__"
                                            }
                                            onChange={(e) => {
                                                const v = e.target.value;
                                                if (v === "__custom__") return;
                                                commitPatch((d) => ({
                                                    ...d,
                                                    bindings: { ...d.bindings, [propKey]: v },
                                                }));
                                            }}
                                            className="col-span-3 rounded-lg border border-slate-200 px-2 py-1 text-[11px] text-slate-700"
                                        >
                                            <option value="">Unbound</option>
                                            {activeSource.sampleFields.map((field) => (
                                                <option key={field} value={field}>
                                                    {field}
                                                </option>
                                            ))}
                                            {currentExpr &&
                                                !activeSource.sampleFields.includes(currentExpr) && (
                                                    <option value="__custom__">Custom path</option>
                                                )}
                                        </select>
                                    </div>
                                    <input
                                        type="text"
                                        value={currentExpr}
                                        onChange={(e) => {
                                            const val = e.target.value;
                                            commitPatch((d) => ({
                                                ...d,
                                                bindings: { ...d.bindings, [propKey]: val },
                                            }));
                                        }}
                                        placeholder={`Path e.g. images[0].url`}
                                        className="w-full rounded-md border border-slate-100 bg-slate-50 px-2 py-1 font-mono text-[10px] text-slate-700 outline-none focus:border-[#EA580C]"
                                    />
                                </div>
                            );
                        })}

                        <div className="flex items-center gap-1.5 pt-1">
                            <input
                                type="text"
                                value={customTargetKey}
                                onChange={(e) => setCustomTargetKey(e.target.value)}
                                placeholder="Add custom prop (e.g. badge)"
                                className="flex-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px]"
                            />
                            <button
                                type="button"
                                onClick={() => {
                                    const clean = customTargetKey.trim().replace(/[^a-zA-Z0-9_]/g, "");
                                    if (!clean) return;
                                    commitPatch((d) => ({
                                        ...d,
                                        bindings: { ...d.bindings, [clean]: "" },
                                    }));
                                    setCustomTargetKey("");
                                }}
                                className="rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-700"
                            >
                                + Field
                            </button>
                        </div>
                    </div>

                    {/* STATE PREVIEW & MESSAGES */}
                    <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3">
                        <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800">
                                <Eye size={13} className="text-[#EA580C]" />
                                Component State Preview
                            </span>
                        </div>
                        <select
                            value={dataSource?.previewState || "auto"}
                            onChange={(e) =>
                                commitPatch((d) => ({ ...d, previewState: e.target.value }))
                            }
                            className={inputCls}
                        >
                            {PREVIEW_STATES.map((st) => (
                                <option key={st.id} value={st.id}>
                                    {st.label}
                                </option>
                            ))}
                        </select>
                        <div className="grid grid-cols-2 gap-2">
                            <div>
                                <label className={labelCls}>Empty Text</label>
                                <input
                                    type="text"
                                    value={stateLabels.emptyText || ""}
                                    onChange={(e) =>
                                        commitPatch((d) => ({
                                            ...d,
                                            states: { ...d.states, emptyText: e.target.value },
                                        }))
                                    }
                                    placeholder="No records found"
                                    className={inputCls}
                                />
                            </div>
                            <div>
                                <label className={labelCls}>Error Text</label>
                                <input
                                    type="text"
                                    value={stateLabels.errorText || ""}
                                    onChange={(e) =>
                                        commitPatch((d) => ({
                                            ...d,
                                            states: { ...d.states, errorText: e.target.value },
                                        }))
                                    }
                                    placeholder="Failed to load"
                                    className={inputCls}
                                />
                            </div>
                        </div>
                    </div>

                    {/* MOCK / LIVE API TEST INSPECTOR */}
                    <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                            Test API & Response Inspector
                        </p>
                        {activeSource.endpoint.includes(":slug") && (
                            <div>
                                <label className={labelCls}>Store Slug (for Live Test)</label>
                                <input
                                    type="text"
                                    value={testSlug}
                                    onChange={(e) => setTestSlug(e.target.value)}
                                    placeholder="e.g. demo-store"
                                    className={inputCls}
                                />
                            </div>
                        )}
                        <div className="grid grid-cols-2 gap-2">
                            <button
                                type="button"
                                disabled={testLoading}
                                onClick={() => handleRunTest("mock")}
                                className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                            >
                                <Play size={11} />
                                Mock Preview
                            </button>
                            <button
                                type="button"
                                disabled={testLoading || !activeSource.liveSupported}
                                onClick={() => handleRunTest("live")}
                                className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#EA580C] py-1.5 text-[11px] font-bold text-white hover:bg-orange-700 disabled:opacity-45"
                            >
                                <RefreshCw size={11} className={testLoading ? "animate-spin" : ""} />
                                Live Test API
                            </button>
                        </div>

                        {testResult && (
                            <div
                                className={`rounded-lg p-2 text-[11px] ${
                                    testResult.ok
                                        ? "bg-emerald-50 text-emerald-800"
                                        : "bg-red-50 text-red-700"
                                }`}
                            >
                                <p className="font-semibold">
                                    {testResult.ok
                                        ? `Response OK (${testResult.source})`
                                        : testResult.error || "API call failed"}
                                </p>
                            </div>
                        )}

                        {(Object.keys(previewMapped).length > 0 || previewCollection) && (
                            <div className="space-y-2 rounded-lg bg-white p-2.5 text-[11px] text-slate-700 ring-1 ring-slate-200">
                                <p className="flex items-center gap-1 font-semibold text-emerald-700">
                                    <CheckCircle2 size={12} />
                                    {previewCollection
                                        ? `${previewCollection.items.length} of ${previewCollection.total} items matched`
                                        : "Mapped Output Ready"}
                                </p>
                                <pre className="max-h-28 overflow-auto font-mono text-[10px] text-slate-600">
                                    {JSON.stringify(
                                        Object.keys(previewMapped).length > 0
                                            ? previewMapped
                                            : getByPath(activePayload, effectiveDataPath) ?? activePayload,
                                        null,
                                        2
                                    )}
                                </pre>
                                {onApplyMappedPreview && Object.keys(previewMapped).length > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => onApplyMappedPreview(previewMapped)}
                                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700"
                                    >
                                        <Play size={11} />
                                        Apply Mapped Sample to Element
                                    </button>
                                )}
                            </div>
                        )}
                    </div>
                </>
            )}
        </div>
    );
}
