import { isElementPlaceholder } from "../elementConfig";

export default function CanvasRenderer({
  elements = [],
  selectedElement,
  onSelectElement,
  onUpdateElement,
  children,
}) {
  return (
    <div className="relative h-full w-full">
      {children}

      {elements.length > 0 && (
        <div className="space-y-3 border-t border-dashed border-gray-200 p-6">
          {elements.map((el) => {
            const faded = isElementPlaceholder(el);
            const isSelected = selectedElement === el.id;

            const handleTextChange = (e) => {
              const nextContent = e.target.value;
              onUpdateElement?.(el.id, {
                content: nextContent,
                isPlaceholder: nextContent.trim().length === 0,
              });
            };

            return (
              <div
                key={el.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectElement?.(el.id);
                }}
                className={`rounded-lg border p-3 transition-all ${
                  faded
                    ? "border-dashed border-gray-300 bg-gray-50/70 opacity-55"
                    : "border-transparent opacity-100"
                } ${
                  isSelected
                    ? "ring-2 ring-orange-500"
                    : "hover:border-orange-200"
                }`}
              >
                {el.type === "heading" ? (
                  <input
                    type="text"
                    value={el.content || ""}
                    placeholder={el.placeholder || "Enter the heading"}
                    onChange={handleTextChange}
                    className="w-full bg-transparent text-2xl font-bold text-gray-900 placeholder:text-gray-500 focus:outline-none"
                  />
                ) : (
                  <textarea
                    rows={2}
                    value={el.content || ""}
                    placeholder={el.placeholder || `Enter ${el.name}...`}
                    onChange={handleTextChange}
                    className="w-full resize-none bg-transparent text-sm text-gray-800 placeholder:text-gray-500 focus:outline-none"
                  />
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}