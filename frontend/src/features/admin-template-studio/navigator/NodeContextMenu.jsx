// src/features/admin-template-studio/navigator/NodeContextMenu.jsx

import { useEffect, useRef } from "react";
import {
    MousePointerClick,
    Plus,
    Box,
    Files,
    Copy,
    Scissors,
    ClipboardPaste,
    BookmarkPlus,
    Pencil,
    Eye,
    EyeOff,
    Lock,
    Unlock,
    Trash2,
    Home,
    Settings2,
} from "lucide-react";

export default function NodeContextMenu({
    menuState,
    hasClipboard = false,
    sidebarTheme = "light",
    onClose,
    onAction,
}) {
    const ref = useRef(null);

    useEffect(() => {
        if (!menuState) return undefined;
        const onClick = (e) => {
            if (ref.current && !ref.current.contains(e.target)) {
                onClose?.();
            }
        };
        const onKey = (e) => {
            if (e.key === "Escape") onClose?.();
        };
        document.addEventListener("mousedown", onClick);
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("mousedown", onClick);
            document.removeEventListener("keydown", onKey);
        };
    }, [menuState, onClose]);

    if (!menuState?.node) return null;

    const { node, x, y } = menuState;
    const isDark = sidebarTheme === "dark";
    const isLocked = Boolean(node.locked);
    const isHidden = node.visible === false;

    const items = [];

    if (node.nodeType === "page") {
        items.push(
            { id: "select", label: "Open Page", icon: MousePointerClick },
            !node.isHomePage && { id: "set_home", label: "Set as Homepage", icon: Home },
            { id: "duplicate", label: "Duplicate", icon: Files },
            { id: "rename", label: "Rename", shortcut: "F2", icon: Pencil },
            { id: "page_seo", label: "SEO & Page Settings", icon: Settings2 },
            {
                id: "toggle_nav",
                label: node.showInNav === false ? "Show in Navigation" : "Hide from Navigation",
                icon: node.showInNav === false ? Eye : EyeOff,
            },
            !node.isHomePage && {
                id: "delete",
                label: "Delete Page",
                shortcut: "Del",
                icon: Trash2,
                danger: true,
                disabled: isLocked,
            }
        );
    } else if (node.nodeType === "section" || node.nodeType === "container") {
        const isFixed = node.sectionId === "navbar" || node.sectionId === "footer";
        items.push(
            { id: "select", label: "Select", icon: MousePointerClick },
            { id: "add_element", label: "Add Element", icon: Plus, disabled: isLocked },
            { id: "add_container", label: "Add Container", icon: Box, disabled: isLocked },
            !isFixed && { id: "duplicate", label: "Duplicate", shortcut: "Ctrl+D", icon: Files },
            !isFixed && { id: "copy", label: "Copy", shortcut: "Ctrl+C", icon: Copy },
            !isFixed && { id: "cut", label: "Cut", shortcut: "Ctrl+X", icon: Scissors, disabled: isLocked },
            hasClipboard && { id: "paste", label: "Paste", shortcut: "Ctrl+V", icon: ClipboardPaste },
            !isFixed && { id: "save_library", label: "Save to Section Library", icon: BookmarkPlus },
            { id: "rename", label: "Rename", shortcut: "F2", icon: Pencil },
            node.sectionId !== "navbar" && {
                id: "toggle_visible",
                label: isHidden ? "Show Section" : "Hide Section",
                icon: isHidden ? Eye : EyeOff,
            },
            {
                id: "toggle_lock",
                label: isLocked ? "Unlock" : "Lock",
                icon: isLocked ? Unlock : Lock,
            },
            node.sectionId !== "navbar" && {
                id: "delete",
                label: "Delete",
                shortcut: "Del",
                icon: Trash2,
                danger: true,
                disabled: isLocked,
            }
        );
    } else if (node.nodeType === "element") {
        items.push(
            { id: "select", label: "Select", icon: MousePointerClick },
            { id: "duplicate", label: "Duplicate", shortcut: "Ctrl+D", icon: Files },
            { id: "copy", label: "Copy", shortcut: "Ctrl+C", icon: Copy },
            { id: "cut", label: "Cut", shortcut: "Ctrl+X", icon: Scissors, disabled: isLocked },
            hasClipboard && { id: "paste", label: "Paste", shortcut: "Ctrl+V", icon: ClipboardPaste },
            { id: "rename", label: "Rename", shortcut: "F2", icon: Pencil },
            {
                id: "toggle_visible",
                label: isHidden ? "Show Element" : "Hide Element",
                icon: isHidden ? Eye : EyeOff,
            },
            {
                id: "toggle_lock",
                label: isLocked ? "Unlock" : "Lock",
                icon: isLocked ? Unlock : Lock,
            },
            {
                id: "delete",
                label: "Delete",
                shortcut: "Del",
                icon: Trash2,
                danger: true,
                disabled: isLocked,
            }
        );
    } else if (node.nodeType === "global") {
        items.push({ id: "select", label: "Select Global Component", icon: MousePointerClick });
    }

    const filtered = items.filter(Boolean);
    if (filtered.length === 0) return null;

    const left = typeof window !== "undefined" ? Math.min(x, window.innerWidth - 220) : x;
    const top = typeof window !== "undefined" ? Math.min(y, window.innerHeight - 320) : y;

    return (
        <div
            ref={ref}
            style={{ left: `${Math.max(8, left)}px`, top: `${Math.max(8, top)}px` }}
            className={`fixed z-[120] w-52 rounded-lg border py-1.5 text-xs shadow-2xl ${
                isDark
                    ? "border-neutral-700 bg-[#1f1f1f] text-neutral-100"
                    : "border-gray-200 bg-white text-gray-800"
            }`}
        >
            {filtered.map((item) => {
                const Icon = item.icon;
                return (
                    <button
                        key={item.id}
                        type="button"
                        disabled={item.disabled}
                        onClick={() => {
                            if (item.disabled) return;
                            onAction?.(item.id, node);
                            onClose?.();
                        }}
                        className={`flex w-full items-center justify-between gap-2 px-3 py-1.5 text-left transition disabled:cursor-not-allowed disabled:opacity-40 ${
                            item.danger
                                ? isDark
                                    ? "text-red-400 hover:bg-red-500/15"
                                    : "text-red-600 hover:bg-red-50"
                                : isDark
                                ? "hover:bg-neutral-800"
                                : "hover:bg-gray-50"
                        }`}
                    >
                        <span className="flex min-w-0 items-center gap-2">
                            <Icon size={13} className="shrink-0 opacity-80" />
                            <span className="truncate">{item.label}</span>
                        </span>
                        {item.shortcut && (
                            <span className="text-[10px] opacity-50">{item.shortcut}</span>
                        )}
                    </button>
                );
            })}
        </div>
    );
}
