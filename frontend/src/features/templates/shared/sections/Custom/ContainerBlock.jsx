// src/features/templates/shared/sections/Custom/ContainerBlock.jsx
import { useState } from "react";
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
import ElementRenderer from "./ElementRenderer";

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
}) {
    const [dragOver, setDragOver] = useState(false);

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

    return (
        <div
            data-studio-container={containerPath}
            data-layout-node={containerPath}
            data-layout-mode={effectiveMode}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            style={surfaceStyle}
            className={`w-full transition ${
                isNested && editor
                    ? "min-h-[56px] rounded-xl border border-dashed border-slate-200/80 p-1.5"
                    : ""
            } ${dragOver ? "ring-2 ring-inset ring-orange-500 bg-orange-50/25" : ""}`}
        >
            {visibleElements.length > 0 ? (
                visibleElements.map((child, idx) => {
                    const childIsContainer = isContainerNode(child);
                    const isSelected =
                        editor &&
                        selectedElement?.type === "child" &&
                        selectedElement?.elementId === child.id;

                    const isHidden = child.visible === false;
                    const cLayout = child.layout || {};
                    const effectiveChildPos = cLayout.position || (effectiveMode === "absolute" ? "absolute" : "static");
                    const childBoxStyle = buildChildLayoutStyle(cLayout, effectiveMode, idx);
                    const childLayoutKey = `${containerPath}:${child.id}`;

                    return (
                        <div
                            key={child.id}
                            data-studio-child={child.id}
                            data-layout-node={childLayoutKey}
                            style={childBoxStyle}
                            draggable={editor && effectiveChildPos === "static"}
                            onDragStart={
                                editor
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
                                editor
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
                                editor
                                    ? (e) => {
                                          const raw =
                                              e.dataTransfer?.getData(
                                                  "application/tandav-component"
                                              ) ||
                                              e.dataTransfer?.getData(
                                                  "application/tandav-studio-node"
                                              );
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
                                editor
                                    ? (e) => {
                                          e.stopPropagation();
                                          onSelectChildElement?.(containerPath, child);
                                      }
                                    : undefined
                            }
                            className={`relative transition ${
                                editor
                                    ? `group/child cursor-pointer rounded-xl ${
                                          childIsContainer ? "p-1" : "p-2"
                                      } ${
                                          isSelected
                                              ? "ring-2 ring-orange-500 bg-orange-50/15"
                                              : "hover:ring-1 hover:ring-orange-300"
                                      } ${isHidden ? "opacity-45" : ""}`
                                    : ""
                            }`}
                        >
                            {editor && (
                                <div
                                    className={`absolute -top-3 right-2 z-30 flex items-center gap-1 rounded-md border border-orange-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-gray-700 shadow-sm ${
                                        isSelected ? "flex" : "hidden group-hover/child:flex"
                                    }`}
                                    onClick={(e) => e.stopPropagation()}
                                >
                                    <span className="text-orange-600">
                                        {child.label || child.kind}
                                    </span>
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
                                            onMutateContainerChild?.(
                                                containerPath,
                                                child.id,
                                                "duplicate"
                                            )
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
                                    selectedElement={selectedElement}
                                    onSelectChildElement={onSelectChildElement}
                                    onMutateContainerChild={onMutateContainerChild}
                                    onDropComponentInContainer={onDropComponentInContainer}
                                    isNested
                                />
                            ) : (
                                <ElementRenderer
                                    kind={child.kind}
                                    data={child.data || {}}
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
                                />
                            )}
                        </div>
                    );
                })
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
    background = "white",
    spacing = "compact",
    editor = false,
    selectedElement = null,
    onSelectChildElement,
    onMutateContainerChild,
    onDropComponentInContainer,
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
                />
            </div>
        </section>
    );
}
