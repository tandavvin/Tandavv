// src/features/admin-template-studio/components/SidebarHeader.jsx

import { useEffect, useRef, useState } from "react";
import {
    FolderTree,
    ChevronDown,
    MoreHorizontal,
    PanelLeftClose,
    Sun,
    Moon,
    LayoutGrid,
    ChevronsDownUp,
    ChevronsUpDown,
} from "lucide-react";

export default function SidebarHeader({
    projectName = "My Website",
    pageCount = 1,
    pages = [],
    activePageId,
    sidebarTheme = "light",
    onToggleTheme,
    onSelectPage,
    onExpandAll,
    onCollapseAll,
    onOpenMultiPageOverview,
    onCollapseSidebar,
}) {
    const [projectOpen, setProjectOpen] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    const menuRef = useRef(null);

    const isDark = sidebarTheme === "dark";

    useEffect(() => {
        const handleOutside = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) {
                setProjectOpen(false);
                setMenuOpen(false);
            }
        };
        document.addEventListener("mousedown", handleOutside);
        return () => document.removeEventListener("mousedown", handleOutside);
    }, []);

    return (
        <div
            ref={menuRef}
            className={`relative flex h-12 shrink-0 items-center justify-between gap-2 border-b px-3 ${
                isDark
                    ? "border-neutral-800 bg-[#171717] text-white"
                    : "border-gray-200 bg-white text-gray-900"
            }`}
        >
            {/* Project Selector Dropdown */}
            <button
                type="button"
                onClick={() => {
                    setProjectOpen((v) => !v);
                    setMenuOpen(false);
                }}
                title="Switch active page or project overview"
                className={`flex min-w-0 flex-1 items-center gap-2 rounded-md px-1.5 py-1 text-left transition ${
                    isDark ? "hover:bg-neutral-800" : "hover:bg-gray-100"
                }`}
            >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-[#EA580C] text-white">
                    <FolderTree size={13} />
                </span>
                <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-bold leading-tight">
                        {projectName}
                    </span>
                    <span
                        className={`block truncate text-[10px] ${
                            isDark ? "text-neutral-400" : "text-gray-400"
                        }`}
                    >
                        {pageCount} {pageCount === 1 ? "Page" : "Pages"} · Project
                    </span>
                </span>
                <ChevronDown size={13} className="shrink-0 opacity-60" />
            </button>

            {/* Right Controls */}
            <div className="flex shrink-0 items-center gap-0.5">
                <button
                    type="button"
                    onClick={onToggleTheme}
                    title={isDark ? "Switch to Light IDE Sidebar" : "Switch to Dark IDE Sidebar"}
                    aria-label="Toggle sidebar theme"
                    className={`rounded p-1.5 transition ${
                        isDark
                            ? "text-[#ECB150] hover:bg-neutral-800"
                            : "text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                    }`}
                >
                    {isDark ? <Sun size={13} /> : <Moon size={13} />}
                </button>

                <button
                    type="button"
                    onClick={() => {
                        setMenuOpen((v) => !v);
                        setProjectOpen(false);
                    }}
                    title="Explorer Actions"
                    aria-label="Explorer Actions"
                    className={`rounded p-1.5 transition ${
                        isDark
                            ? "text-neutral-400 hover:bg-neutral-800 hover:text-white"
                            : "text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                    }`}
                >
                    <MoreHorizontal size={14} />
                </button>

                <button
                    type="button"
                    onClick={onCollapseSidebar}
                    title="Collapse Sidebar"
                    aria-label="Collapse Sidebar"
                    className={`rounded p-1.5 transition ${
                        isDark
                            ? "text-neutral-400 hover:bg-neutral-800 hover:text-white"
                            : "text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                    }`}
                >
                    <PanelLeftClose size={14} />
                </button>
            </div>

            {/* Project Pages Quick Switcher Dropdown */}
            {projectOpen && (
                <div
                    className={`absolute left-2 top-11 z-50 w-60 rounded-lg border py-1.5 shadow-xl ${
                        isDark
                            ? "border-neutral-700 bg-[#1f1f1f] text-neutral-100"
                            : "border-gray-200 bg-white text-gray-800"
                    }`}
                >
                    <p
                        className={`px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${
                            isDark ? "text-neutral-400" : "text-gray-400"
                        }`}
                    >
                        Jump to Page
                    </p>
                    {pages.map((p) => {
                        const active = p.id === activePageId;
                        return (
                            <button
                                key={p.id}
                                type="button"
                                onClick={() => {
                                    onSelectPage?.(p.id);
                                    setProjectOpen(false);
                                }}
                                className={`flex w-full items-center justify-between px-3 py-1.5 text-left text-xs transition ${
                                    active
                                        ? "bg-[#EA580C]/15 font-semibold text-[#EA580C]"
                                        : isDark
                                        ? "hover:bg-neutral-800"
                                        : "hover:bg-gray-50"
                                }`}
                            >
                                <span className="truncate">{p.name}</span>
                                <span className="font-mono text-[10px] opacity-60">
                                    {p.slug}
                                </span>
                            </button>
                        );
                    })}
                    <div
                        className={`mt-1 border-t pt-1 ${
                            isDark ? "border-neutral-800" : "border-gray-100"
                        }`}
                    >
                        <button
                            type="button"
                            onClick={() => {
                                setProjectOpen(false);
                                onOpenMultiPageOverview?.();
                            }}
                            className={`flex w-full items-center gap-2 px-3 py-1.5 text-xs font-medium ${
                                isDark ? "hover:bg-neutral-800" : "hover:bg-gray-50"
                            }`}
                        >
                            <LayoutGrid size={12} className="text-[#EA580C]" />
                            Multi-Page Overview
                        </button>
                    </div>
                </div>
            )}

            {/* More Actions Menu */}
            {menuOpen && (
                <div
                    className={`absolute right-2 top-11 z-50 w-48 rounded-lg border py-1 shadow-xl ${
                        isDark
                            ? "border-neutral-700 bg-[#1f1f1f] text-neutral-100"
                            : "border-gray-200 bg-white text-gray-800"
                    }`}
                >
                    <button
                        type="button"
                        onClick={() => {
                            onExpandAll?.();
                            setMenuOpen(false);
                        }}
                        className={`flex w-full items-center gap-2 px-3 py-1.5 text-xs ${
                            isDark ? "hover:bg-neutral-800" : "hover:bg-gray-50"
                        }`}
                    >
                        <ChevronsUpDown size={13} />
                        Expand All Nodes
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            onCollapseAll?.();
                            setMenuOpen(false);
                        }}
                        className={`flex w-full items-center gap-2 px-3 py-1.5 text-xs ${
                            isDark ? "hover:bg-neutral-800" : "hover:bg-gray-50"
                        }`}
                    >
                        <ChevronsDownUp size={13} />
                        Collapse All Nodes
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            onOpenMultiPageOverview?.();
                            setMenuOpen(false);
                        }}
                        className={`flex w-full items-center gap-2 px-3 py-1.5 text-xs ${
                            isDark ? "hover:bg-neutral-800" : "hover:bg-gray-50"
                        }`}
                    >
                        <LayoutGrid size={13} />
                        Site Map Overview
                    </button>
                </div>
            )}
        </div>
    );
}
