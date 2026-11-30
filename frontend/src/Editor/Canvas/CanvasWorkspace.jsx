import { useState } from "react";
import { createDroppedElement } from "../elementConfig";

export default function CanvasWorkspace({
  viewport,
  config,
  activeSection,
  setActiveSection,
  setSelectedElement,
  setIsPropertiesOpen,
  onAddElement,
  user,
  children,
}) {
  const [isDragOver, setIsDragOver] = useState(false);

  const handleDragOver = (e) => {
    if (e.dataTransfer?.types?.includes("application/tandav-component")) {
      e.preventDefault();
      e.dataTransfer.dropEffect = "copy";
      if (!isDragOver) setIsDragOver(true);
    }
  };

  const handleDragLeave = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setIsDragOver(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);

    const raw = e.dataTransfer?.getData("application/tandav-component");
    if (!raw) return;

    try {
      const parsed = JSON.parse(raw);
      const newElement = createDroppedElement(parsed);
      onAddElement?.(newElement);
      setSelectedElement?.(newElement.id);
      setIsPropertiesOpen?.(true);
    } catch (err) {
      console.error("Failed to parse dropped component:", err);
    }
  };

  return (
    <main
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="relative flex h-full flex-1 flex-col overflow-hidden bg-gray-200"
    >
      <div className="flex flex-1 items-start justify-center overflow-auto p-8 [scrollbar-width:thin]">
        <div
          className={`my-auto overflow-hidden rounded-lg bg-white shadow-2xl transition-all duration-300 ${
            isDragOver ? "ring-2 ring-orange-500 ring-offset-2" : ""
          } ${
            viewport === "mobile"
              ? "w-[380px]"
              : viewport === "tablet"
              ? "w-[768px]"
              : viewport === "laptop"
              ? "w-[1024px]"
              : "w-full max-w-7xl"
          }`}
        >
          {children}
        </div>
      </div>
    </main>
  );
}