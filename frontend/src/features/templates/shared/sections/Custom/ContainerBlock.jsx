// src/features/templates/shared/sections/Custom/ContainerBlock.jsx
import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Copy, Plus, Trash2 } from "lucide-react";
import SectionHeader from "../../components/SectionHeader";
import { buildInlineStyle, sectionTheme, spacingClass } from "../../utils/sectionStyles";
import {
    buildChildLayoutStyle,
    buildContainerLayoutStyle,
    getNodeChildrenList,
    isContainerNode,
    resolveContainerEffectiveMode,
} from "../../../../admin-template-studio/utils/layoutEngine";
import { getApiSourceById } from "../../../../admin-template-studio/api-library/apiRegistryService";
import { resolveCollectionFromResponse } from "../../../../admin-template-studio/api-library/responseMapper";
import {
    executeApiSource,
    executeStudioAction,
} from "../../../runtime/services/storefrontRuntimeService";
import ElementRenderer from "./ElementRenderer";
import { DynamicStateView } from "./DynamicWidgets";

function getRepeaterInitialPayload(dataSource, storeConfig) {
    if (!dataSource?.sourceId) return null;
    if (
        (dataSource.sourceId === "store-products" ||
            dataSource.sourceId === "products.list" ||
            dataSource.sourceId === "search.products") &&
        Array.isArray(storeConfig?.products?.items) &&
        storeConfig.products.items.length > 0
    ) {
        return { ...storeConfig, items: storeConfig.products.items };
    }
    return getApiSourceById(dataSource.sourceId)?.samplePayload || null;
}

function ContainerSurface({
    containerPath,
    containerNode,
    layoutMode = "stack",
    layout: propLayout = {},
    gap = "20px",
    theme,
    editor = false,
    selectedElement = null,
    onSelectChildElement,
    onMutateContainerChild,
    onDropComponentInContainer,
    isNested = false,
    recordContext = null,
    storeConfig = null,
    storeSlug = "",
    storeId = "",
    isLoggedIn = false,
    user = null,
    onOpenAuth = null,
    onLogout = null,
    onNavigate = null,
}) {
    const [dragOver, setDragOver] = useState(false);
    const [remoteRepeaterPayload, setRemoteRepeaterPayload] = useState(null);
    const [repeaterLoading, setRepeaterLoading] = useState(false);
    const [repeaterError, setRepeaterError] = useState("");

    const dataSource = containerNode?.dataSource || null;
    const isRepeater = Boolean(
        dataSource?.sourceId && dataSource?.collection?.enabled
    );

    useEffect(() => {
        if (editor || !isRepeater || !dataSource?.sourceId) return undefined;
        let cancelled = false;
        Promise.resolve().then(() => {
            if (cancelled) return;
            setRepeaterLoading(true);
            setRepeaterError("");
        });
        executeApiSource(dataSource.sourceId, {
            slug: storeSlug,
            storeId,
            params: dataSource.params || {},
            mode: storeSlug ? "live" : "mock",
            fallbackStore: storeConfig,
        })
            .then((payload) => {
                if (!cancelled) setRemoteRepeaterPayload(payload);
            })
            .catch((err) => {
                if (!cancelled) setRepeaterError(err?.message || "Failed to load collection");
            })
            .finally(() => {
                if (!cancelled) setRepeaterLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [editor, isRepeater, dataSource?.sourceId, dataSource?.params, storeSlug, storeId, storeConfig]);

    const repeaterCollection = useMemo(() => {
        if (!isRepeater) return null;
        const spec = getApiSourceById(dataSource.sourceId);
        const payload =
            remoteRepeaterPayload || getRepeaterInitialPayload(dataSource, storeConfig);
        if (!payload) return { items: [], total: 0 };
        const effectivePath =
            dataSource.dataPath !== undefined && dataSource.dataPath !== ""
                ? dataSource.dataPath
                : spec?.defaultDataPath || "items";
        return resolveCollectionFromResponse(payload, {
            dataPath: effectivePath,
            category: dataSource.params?.category,
            search: dataSource.params?.search,
            sort: dataSource.params?.sort,
            page: dataSource.params?.page || 1,
            limit: dataSource.params?.limit || 12,
        });
    }, [isRepeater, dataSource, remoteRepeaterPayload, storeConfig]);

    const children = getNodeChildrenList(containerNode);
    const visibleElements = children.filter((el) =>
        editor ? true : el?.visible !== false
    );

    const mergedLayout = {
        ...(propLayout || {}),
        ...(containerNode?.layout || {}),
    };
    const effectiveMode = resolveContainerEffectiveMode(
        containerNode || { layoutMode },
        mergedLayout
    );
    const surfaceStyle = {
        ...buildContainerLayoutStyle(mergedLayout, layoutMode, gap),
        ...buildInlineStyle({
            styles: containerNode?.styles || {},
            customCss: containerNode?.customCss || "",
        }),
    };

    const handleDragOver = (e) => {
        if (!editor) return;
        const types = e.dataTransfer?.types;
        if (
            types?.includes("application/tandav-component") ||
            types?.includes("application/tandav-studio-node")
        ) {
            e.preventDefault();
            e.stopPropagation();
            setDragOver(true);
        }
    };

    const handleDragLeave = () => {
        if (dragOver) setDragOver(false);
    };

    const handleDrop = (e) => {
        if (!editor) return;
        const raw =
            e.dataTransfer?.getData("application/tandav-component") ||
            e.dataTransfer?.getData("application/tandav-studio-node");
        if (!raw) return;
        e.preventDefault();
        e.stopPropagation();
        setDragOver(false);
        try {
            const payload = JSON.parse(raw);
            onDropComponentInContainer?.(containerPath, payload);
        } catch {
            // ignore invalid payload
        }
    };

    const handleContainerActionClick = (e) => {
        if (editor || !containerNode?.action?.type || containerNode.action.type === "none") {
            return;
        }
        if (e.target.closest?.("button, a, input, select, textarea")) return;
        executeStudioAction(containerNode.action, {
            item: recordContext,
            storeSlug,
            onNavigate,
            onOpenAuth,
            onLogout,
        });
    };

    if (
        editor &&
        dataSource?.previewState &&
        dataSource.previewState !== "auto"
    ) {
        return (
            <DynamicStateView
                status={dataSource.previewState}
                states={dataSource.states}
                title={containerNode?.label}
                cardCls={theme?.card || "border-gray-200 bg-white"}
                textHeading={theme?.heading || "text-gray-900"}
                textBody={theme?.text || "text-gray-600"}
            />
        );
    }

    if (isRepeater && repeaterLoading && !repeaterCollection?.items?.length) {
        return (
            <DynamicStateView
                status="loading"
                states={dataSource?.states}
                cardCls={theme?.card || "border-gray-200 bg-white"}
            />
        );
    }

    if (isRepeater && repeaterError && !repeaterCollection?.items?.length) {
        return (
            <DynamicStateView
                status="error"
                states={{ errorText: repeaterError, ...(dataSource?.states || {}) }}
            />
        );
    }

    if (isRepeater && (!repeaterCollection?.items || repeaterCollection.items.length === 0)) {
        return (
            <DynamicStateView
                status="empty"
                states={{
                    emptyText:
                        dataSource?.collection?.emptyMessage ||
                        dataSource?.states?.emptyText ||
                        "No items available right now.",
                }}
                cardCls={theme?.card || "border-gray-200 bg-white"}
                textHeading={theme?.heading || "text-gray-900"}
                textBody={theme?.text || "text-gray-600"}
            />
        );
    }

    const renderChildNode = (child, idx, activeRecord, recIdx = 0) => {
        const isCloneRow = isRepeater && recIdx > 0;
        const childIsContainer = isContainerNode(child);
        const isSelected =
            editor &&
            !isCloneRow &&
            selectedElement?.type === "child" &&
            selectedElement?.elementId === child.id;

        const isHidden = child.visible === false;
        const cLayout = child.layout || {};
        const effectiveChildPos =
            cLayout.position || (effectiveMode === "absolute" ? "absolute" : "static");
        const childBoxStyle = buildChildLayoutStyle(cLayout, effectiveMode, idx);
        const childLayoutKey = `${containerPath}:${child.id}`;
        const domKey = isRepeater
            ? `${activeRecord?._id || activeRecord?.id || recIdx}-${child.id}`
            : child.id;

        return (
            <div
                key={domKey}
                data-studio-child={isCloneRow ? undefined : child.id}
                data-repeater-item={isCloneRow ? String(recIdx) : undefined}
                data-layout-node={isCloneRow ? undefined : childLayoutKey}
                style={childBoxStyle}
                draggable={editor && !isCloneRow && effectiveChildPos === "static"}
                onDragStart={
                    editor && !isCloneRow
                        ? (e) => {
                              e.stopPropagation();
                              e.dataTransfer.setData(
                                  "application/tandav-component",
                                  JSON.stringify({
                                      moveExistingChild: true,
                                      fromSectionId: String(containerPath).split(":")[0],
                                      fromContainerPath: containerPath,
                                      elementId: child.id,
                                  })
                              );
                              e.dataTransfer.effectAllowed = "move";
                          }
                        : undefined
                }
                onDragOver={
                    editor && !isCloneRow
                        ? (e) => {
                              const types = e.dataTransfer?.types;
                              if (
                                  types?.includes("application/tandav-component") ||
                                  types?.includes("application/tandav-studio-node")
                              ) {
                                  e.preventDefault();
                                  e.stopPropagation();
                              }
                          }
                        : undefined
                }
                onDrop={
                    editor && !isCloneRow
                        ? (e) => {
                              const raw =
                                  e.dataTransfer?.getData("application/tandav-component") ||
                                  e.dataTransfer?.getData("application/tandav-studio-node");
                              if (!raw) return;
                              e.preventDefault();
                              e.stopPropagation();
                              setDragOver(false);
                              try {
                                  const payload = JSON.parse(raw);
                                  onDropComponentInContainer?.(
                                      childIsContainer ? childLayoutKey : containerPath,
                                      payload,
                                      childIsContainer ? null : child.id
                                  );
                              } catch {
                                  // ignore invalid payload
                              }
                          }
                        : undefined
                }
                onClick={
                    editor && !isCloneRow
                        ? (e) => {
                              e.stopPropagation();
                              onSelectChildElement?.(containerPath, child);
                          }
                        : undefined
                }
                className={`relative transition ${
                    editor && !isCloneRow
                        ? `group/child cursor-pointer rounded-xl ${
                              childIsContainer ? "p-1" : "p-2"
                          } ${
                              isSelected
                                  ? "ring-2 ring-orange-500 bg-orange-50/15"
                                  : "hover:ring-1 hover:ring-orange-300"
                          } ${isHidden ? "opacity-45" : ""}`
                        : isCloneRow && editor
                          ? "pointer-events-none opacity-85"
                          : ""
                }`}
            >
                {editor && !isCloneRow && (
                    <div
                        className={`absolute -top-3 right-2 z-30 flex items-center gap-1 rounded-md border border-orange-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-gray-700 shadow-sm ${
                            isSelected ? "flex" : "hidden group-hover/child:flex"
                        }`}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <span className="text-orange-600">{child.label || child.kind}</span>
                        <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() =>
                                onMutateContainerChild?.(containerPath, child.id, "up")
                            }
                            title="Move up"
                            className="rounded p-0.5 hover:bg-gray-100 disabled:opacity-30"
                        >
                            <ArrowUp size={11} />
                        </button>
                        <button
                            type="button"
                            disabled={idx === visibleElements.length - 1}
                            onClick={() =>
                                onMutateContainerChild?.(containerPath, child.id, "down")
                            }
                            title="Move down"
                            className="rounded p-0.5 hover:bg-gray-100 disabled:opacity-30"
                        >
                            <ArrowDown size={11} />
                        </button>
                        <button
                            type="button"
                            onClick={() =>
                                onMutateContainerChild?.(containerPath, child.id, "duplicate")
                            }
                            title="Duplicate element"
                            className="rounded p-0.5 hover:bg-gray-100"
                        >
                            <Copy size={11} />
                        </button>
                        <button
                            type="button"
                            onClick={() =>
                                onMutateContainerChild?.(containerPath, child.id, "delete")
                            }
                            title="Delete element"
                            className="rounded p-0.5 text-red-500 hover:bg-red-50"
                        >
                            <Trash2 size={11} />
                        </button>
                    </div>
                )}

                {childIsContainer ? (
                    <ContainerSurface
                        containerPath={childLayoutKey}
                        containerNode={child}
                        layoutMode={child.layoutMode || child.layout?.mode || "flex"}
                        layout={child.layout || {}}
                        gap={child.gap || "12px"}
                        theme={theme}
                        editor={editor}
                        selectedElement={isCloneRow ? null : selectedElement}
                        onSelectChildElement={onSelectChildElement}
                        onMutateContainerChild={onMutateContainerChild}
                        onDropComponentInContainer={onDropComponentInContainer}
                        isNested
                        recordContext={activeRecord}
                        storeConfig={storeConfig}
                        storeSlug={storeSlug}
                        storeId={storeId}
                        isLoggedIn={isLoggedIn}
                        user={user}
                        onOpenAuth={onOpenAuth}
                        onLogout={onLogout}
                        onNavigate={onNavigate}
                    />
                ) : (
                    <ElementRenderer
                        kind={child.kind}
                        data={child.data || {}}
                        dataSource={child.dataSource || null}
                        action={child.action || null}
                        recordContext={activeRecord}
                        storeConfig={storeConfig}
                        storeSlug={storeSlug}
                        storeId={storeId}
                        isLoggedIn={isLoggedIn}
                        user={user}
                        onOpenAuth={onOpenAuth}
                        onLogout={onLogout}
                        onNavigate={onNavigate}
                        styles={child.styles || {}}
                        layout={{
                            ...cLayout,
                            position: undefined,
                            left: undefined,
                            top: undefined,
                            right: undefined,
                            bottom: undefined,
                            zIndex: undefined,
                            width: cLayout.width ? "100%" : undefined,
                            height: cLayout.height ? "100%" : undefined,
                        }}
                        customCss={child.customCss || ""}
                        theme={theme}
                        editor={editor}
                        styleNodeKey={isCloneRow ? undefined : childLayoutKey}
                    />
                )}
            </div>
        );
    };

    return (
        <div
            data-studio-container={containerPath}
            data-layout-node={containerPath}
            data-style-node={containerPath}
            data-layout-mode={effectiveMode}
            data-repeater={isRepeater ? "true" : undefined}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={handleContainerActionClick}
            style={surfaceStyle}
            className={`w-full transition ${
                isNested && editor
                    ? "min-h-[56px] rounded-xl border border-dashed border-slate-200/80 p-1.5"
                    : ""
            } ${dragOver ? "ring-2 ring-inset ring-orange-500 bg-orange-50/25" : ""}`}
        >
            {visibleElements.length > 0 ? (
                isRepeater ? (
                    repeaterCollection.items.map((record, recIdx) =>
                        visibleElements.length === 1 ? (
                            renderChildNode(visibleElements[0], 0, record, recIdx)
                        ) : (
                            <div
                                key={record?._id || record?.id || recIdx}
                                className="flex flex-col gap-2"
                            >
                                {visibleElements.map((child, idx) =>
                                    renderChildNode(child, idx, record, recIdx)
                                )}
                            </div>
                        )
                    )
                ) : (
                    visibleElements.map((child, idx) =>
                        renderChildNode(child, idx, recordContext, 0)
                    )
                )
            ) : (
                editor && (
                    <div className="col-span-full flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-orange-200 bg-orange-50/40 px-6 py-8 text-center">
                        <Plus size={18} className="text-orange-500" />
                        <p className="mt-1.5 text-xs font-semibold text-gray-800">
                            {isNested ? "Empty Nested Container" : "Empty Container"}
                        </p>
                        <p className="mt-1 text-[11px] text-gray-500">
                            Drop elements or nested containers here.
                        </p>
                    </div>
                )
            )}
        </div>
    );
}

export default function ContainerBlock({
    sectionId,
    eyebrow,
    heading,
    subtitle,
    layoutMode = "stack",
    layout: containerLayout = {},
    gap = "20px",
    maxWidth = "max-w-6xl",
    elements = [],
    dataSource = null,
    action = null,
    styles = {},
    customCss = "",
    background = "white",
    spacing = "compact",
    editor = false,
    selectedElement = null,
    onSelectChildElement,
    onMutateContainerChild,
    onDropComponentInContainer,
    storeConfig = null,
    storeSlug = "",
    storeId = "",
    isLoggedIn = false,
    user = null,
    onOpenAuth = null,
    onLogout = null,
    onNavigate = null,
}) {
    const theme = sectionTheme(background);

    return (
        <section className={`@container ${theme.wrap}`}>
            <div className={`mx-auto ${maxWidth || "max-w-6xl"} px-6 ${spacingClass(spacing)}`}>
                {(eyebrow || heading || subtitle) && (
                    <div className="mb-8">
                        <SectionHeader
                            eyebrow={eyebrow}
                            heading={heading}
                            subtitle={subtitle}
                            theme={theme}
                        />
                    </div>
                )}

                <ContainerSurface
                    containerPath={sectionId}
                    containerNode={{
                        layoutMode,
                        layout: containerLayout,
                        gap,
                        elements,
                        dataSource,
                        action,
                        styles,
                        customCss,
                    }}
                    layoutMode={layoutMode}
                    layout={containerLayout}
                    gap={gap}
                    theme={theme}
                    editor={editor}
                    selectedElement={selectedElement}
                    onSelectChildElement={onSelectChildElement}
                    onMutateContainerChild={onMutateContainerChild}
                    onDropComponentInContainer={onDropComponentInContainer}
                    storeConfig={storeConfig}
                    storeSlug={storeSlug}
                    storeId={storeId}
                    isLoggedIn={isLoggedIn}
                    user={user}
                    onOpenAuth={onOpenAuth}
                    onLogout={onLogout}
                    onNavigate={onNavigate}
                />
            </div>
        </section>
    );
}
