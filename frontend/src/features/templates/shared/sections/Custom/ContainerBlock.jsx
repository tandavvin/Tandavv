// src/Templates/Common_Templates/Custom/ContainerBlock.jsx
import { useState } from "react";
import { ArrowDown, ArrowUp, Copy, Plus, Trash2 } from "lucide-react";
import SectionHeader from "../../components/SectionHeader";
import { gridCols, sectionTheme, spacingClass } from "../../utils/sectionStyles";
import ElementRenderer from "./ElementRenderer";

const LAYOUT_CLASSES = {
    stack: "flex flex-col gap-5",
    flex: "flex flex-wrap items-center gap-5",
    "flex-wrap": "flex flex-wrap items-center gap-5",
    "grid-2": `grid gap-6 ${gridCols(2)}`,
    "grid-3": `grid gap-6 ${gridCols(3)}`,
    "grid-4": `grid gap-6 ${gridCols(4)}`,
    absolute: "relative w-full min-h-[360px]",
};

const fmtCssUnit = (val) => {
    if (val === undefined || val === null || val === "") return undefined;
    if (typeof val === "number") return `${val}px`;
    const str = String(val).trim();
    if (!str) return undefined;
    return /^-?\d+(\.\d+)?$/.test(str) ? `${str}px` : str;
};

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
    const [dragOver, setDragOver] = useState(false);

    const visibleElements = (Array.isArray(elements) ? elements : []).filter((el) =>
        editor ? true : el?.visible !== false
    );

    const effectiveMode = containerLayout?.mode || layoutMode || "stack";
    const containerClass = LAYOUT_CLASSES[effectiveMode] || LAYOUT_CLASSES.stack;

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
            onDropComponentInContainer?.(sectionId, payload);
        } catch {
            // ignore invalid payload
        }
    };

    return (
        <section
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`@container ${theme.wrap} ${
                dragOver ? "ring-2 ring-inset ring-orange-500 bg-orange-50/30" : ""
            }`}
        >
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

                {visibleElements.length > 0 ? (
                    <div
                        data-studio-container={sectionId}
                        data-layout-mode={effectiveMode}
                        className={containerClass}
                        style={{
                            gap: containerLayout?.gap || gap || undefined,
                            minHeight: fmtCssUnit(containerLayout?.minHeight) || undefined,
                            padding: containerLayout?.padding || undefined,
                            justifyContent: containerLayout?.justifyContent || undefined,
                            alignItems: containerLayout?.alignItems || undefined,
                            flexDirection:
                                effectiveMode === "flex" || effectiveMode === "flex-wrap"
                                    ? containerLayout?.flexDirection || containerLayout?.direction || undefined
                                    : undefined,
                        }}
                    >
                        {visibleElements.map((child, idx) => {
                            const isSelected =
                                editor &&
                                selectedElement?.type === "child" &&
                                selectedElement?.sectionId === sectionId &&
                                selectedElement?.elementId === child.id;

                            const isHidden = child.visible === false;
                            const cLayout = child.layout || {};
                            const effectiveChildPos =
                                cLayout.position ||
                                (effectiveMode === "absolute" || cLayout.mode === "absolute"
                                    ? "absolute"
                                    : "static");
                            const isChildAbs = effectiveChildPos === "absolute";
                            const hasOffsets = effectiveChildPos !== "static";

                            const childBoxStyle = {
                                width: fmtCssUnit(cLayout.width) || undefined,
                                height: fmtCssUnit(cLayout.height) || undefined,
                                minWidth: fmtCssUnit(cLayout.minWidth) || undefined,
                                maxWidth: fmtCssUnit(cLayout.maxWidth) || undefined,
                                minHeight: fmtCssUnit(cLayout.minHeight) || undefined,
                                maxHeight: fmtCssUnit(cLayout.maxHeight) || undefined,
                                zIndex: cLayout.zIndex !== undefined && cLayout.zIndex !== "" ? cLayout.zIndex : undefined,
                            };

                            if (hasOffsets) {
                                childBoxStyle.position = effectiveChildPos;
                                if (isChildAbs) {
                                    childBoxStyle.left =
                                        cLayout.left !== undefined && cLayout.left !== ""
                                            ? fmtCssUnit(cLayout.left)
                                            : fmtCssUnit(cLayout.x ?? 24);
                                    childBoxStyle.top =
                                        cLayout.top !== undefined && cLayout.top !== ""
                                            ? fmtCssUnit(cLayout.top)
                                            : fmtCssUnit(cLayout.y ?? 24 + idx * 56);
                                    if (cLayout.right !== undefined && cLayout.right !== "") {
                                        childBoxStyle.right = fmtCssUnit(cLayout.right);
                                    }
                                    if (cLayout.bottom !== undefined && cLayout.bottom !== "") {
                                        childBoxStyle.bottom = fmtCssUnit(cLayout.bottom);
                                    }
                                    if (childBoxStyle.zIndex === undefined) {
                                        childBoxStyle.zIndex = idx + 1;
                                    }
                                } else {
                                    if (cLayout.left !== undefined && cLayout.left !== "") childBoxStyle.left = fmtCssUnit(cLayout.left);
                                    else if (cLayout.x !== undefined && cLayout.x !== "" && Number(cLayout.x) !== 0) childBoxStyle.left = fmtCssUnit(cLayout.x);
                                    if (cLayout.top !== undefined && cLayout.top !== "") childBoxStyle.top = fmtCssUnit(cLayout.top);
                                    else if (cLayout.y !== undefined && cLayout.y !== "" && Number(cLayout.y) !== 0) childBoxStyle.top = fmtCssUnit(cLayout.y);
                                    if (cLayout.right !== undefined && cLayout.right !== "") childBoxStyle.right = fmtCssUnit(cLayout.right);
                                    if (cLayout.bottom !== undefined && cLayout.bottom !== "") childBoxStyle.bottom = fmtCssUnit(cLayout.bottom);
                                }
                            }

                            return (
                                <div
                                    key={child.id}
                                    data-studio-child={child.id}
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
                                                          fromSectionId: sectionId,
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
                                                          sectionId,
                                                          payload,
                                                          child.id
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
                                                  onSelectChildElement?.(sectionId, child);
                                              }
                                            : undefined
                                    }
                                    className={`relative transition ${
                                        isChildAbs
                                            ? ""
                                            : effectiveMode === "flex" || effectiveMode === "flex-wrap"
                                            ? "min-w-[140px]"
                                            : "w-full"
                                    } ${
                                        editor
                                            ? `group/child cursor-pointer rounded-xl p-2 ${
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
                                                isSelected
                                                    ? "flex"
                                                    : "hidden group-hover/child:flex"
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
                                                    onMutateContainerChild?.(
                                                        sectionId,
                                                        child.id,
                                                        "up"
                                                    )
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
                                                    onMutateContainerChild?.(
                                                        sectionId,
                                                        child.id,
                                                        "down"
                                                    )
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
                                                        sectionId,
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
                                                    onMutateContainerChild?.(
                                                        sectionId,
                                                        child.id,
                                                        "delete"
                                                    )
                                                }
                                                title="Delete element"
                                                className="rounded p-0.5 text-red-500 hover:bg-red-50"
                                            >
                                                <Trash2 size={11} />
                                            </button>
                                        </div>
                                    )}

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
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    editor && (
                        <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-orange-200 bg-orange-50/40 px-6 py-10 text-center">
                            <Plus size={20} className="text-orange-500" />
                            <p className="mt-2 text-xs font-semibold text-gray-800">
                                Empty Container
                            </p>
                            <p className="mt-1 text-[11px] text-gray-500">
                                Drag elements here or select this container to add headings, buttons, images, or cards.
                            </p>
                        </div>
                    )
                )}
            </div>
        </section>
    );
}
