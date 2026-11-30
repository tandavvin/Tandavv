//Editor/Sidebar/PagesTab.jsx

import { useState } from "react";
import {
    FileText,
    Home,
    Check,
    Plus,
    X,
    Pencil,
    Trash2,
} from "lucide-react";

export default function PagesTab({
    config,
    selectedPageId,
    onSelectPage,
    onAddPage,
    onRenamePage,
    onDeletePage,
}) {
    const pages = Array.isArray(config?.pages)
        ? config.pages
        : [];

    const [showModal, setShowModal] = useState(false);
    const [editingPageId, setEditingPageId] = useState(null);
    const [pageName, setPageName] = useState("");
    const [pageSlug, setPageSlug] = useState("");
    const [error, setError] = useState("");
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deletingPage, setDeletingPage] = useState(null);

    const generateSlug = (value) =>
        value
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "");

    const isEditing = editingPageId !== null;
    const editingPage = pages.find(
        (page) => page.id === editingPageId
    );

    const openCreateModal = () => {
        setEditingPageId(null);
        setPageName("");
        setPageSlug("");
        setError("");
        setShowModal(true);
    };

    const openRenameModal = (page) => {
        setEditingPageId(page.id);
        setPageName(page.name);
        setPageSlug(
            page.slug === "/"
                ? ""
                : page.slug.replace(/^\/+|\/+$/g, "")
        );
        setError("");
        setShowModal(true);
    };

    const closeModal = () => {
        setShowModal(false);
        setEditingPageId(null);
        setPageName("");
        setPageSlug("");
        setError("");
    };

    const handleNameChange = (value) => {
        setPageName(value);

        if (!isEditing) {
            setPageSlug(generateSlug(value));
        }

        setError("");
    };

    const handleDelete = () => {
        if (!deletingPage) return;

        const result = onDeletePage?.(deletingPage.id);

        if (result === false) return;

        setShowDeleteModal(false);
        setDeletingPage(null);
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        const name = pageName.trim();

        if (!name) {
            setError("Please enter a page name.");
            return;
        }

        const isHomePage = editingPage?.slug === "/";
        const slugValue = generateSlug(pageSlug);

        if (!isHomePage && !slugValue) {
            setError("Please enter a valid URL slug.");
            return;
        }

        const slug = isHomePage ? "/" : `/${slugValue}`;

        const duplicate = pages.some(
            (page) =>
                page.id !== editingPageId &&
                page.slug?.toLowerCase() === slug.toLowerCase()
        );

        if (duplicate) {
            setError("This page URL already exists.");
            return;
        }

        const result = isEditing
            ? onRenamePage?.({
                pageId: editingPageId,
                name,
                slug,
            })
            : onAddPage?.({
                name,
                slug,
            });

        if (result === false) {
            setError("Unable to save this page. Please check its URL.");
            return;
        }

        closeModal();
    };

    return (
        <div className="space-y-4 animate-fadeIn">

            <div>
                <h3 className="text-sm font-bold text-gray-900">
                    Website Pages
                </h3>
                <p className="mt-1 text-[11px] text-gray-400">
                    Manage and edit your website pages.
                </p>
            </div>

            <button
                type="button"
                onClick={openCreateModal}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 py-3 text-xs font-semibold text-white shadow-sm transition hover:bg-orange-700 cursor-pointer"
            >
                <Plus size={16} />
                Add New Page
            </button>

            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                    Your Pages
                </span>
                <span className="rounded-md bg-gray-100 px-2 py-1 text-[10px] font-semibold text-gray-500">
                    {pages.length} Pages
                </span>
            </div>

            {pages.length > 0 ? (
                <div className="space-y-2">
                    {pages.map((page) => {
                        const isSelected = page.id === selectedPageId;
                        const isHomePage = page.slug === "/";

                        return (
                            <div
                                key={page.id}
                                className={`flex items-center gap-2 rounded-xl border p-2 transition-all ${isSelected
                                    ? "border-orange-300 bg-orange-50/70 shadow-sm"
                                    : "border-gray-200 bg-white hover:border-orange-200"
                                    }`}
                            >
                                <button
                                    type="button"
                                    onClick={() => onSelectPage?.(page.id)}
                                    aria-pressed={isSelected}
                                    className="flex min-w-0 flex-1 items-center gap-3 p-1 text-left cursor-pointer"
                                >
                                    <div
                                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${isSelected
                                            ? "bg-orange-100 text-orange-600"
                                            : "bg-gray-100 text-gray-500"
                                            }`}
                                    >
                                        {isHomePage ? (
                                            <Home size={17} />
                                        ) : (
                                            <FileText size={17} />
                                        )}
                                    </div>

                                    <div className="min-w-0 flex-1">
                                        <p className={`truncate text-xs font-semibold ${isSelected
                                            ? "text-orange-700"
                                            : "text-gray-800"
                                            }`}>
                                            {page.name}
                                            {isHomePage && (
                                                <span className="ml-1 text-[9px] font-medium text-gray-400">
                                                    (Homepage)
                                                </span>
                                            )}
                                        </p>

                                        <p className="mt-1 truncate text-[10px] text-gray-400">
                                            {page.slug}
                                        </p>
                                    </div>

                                    {isSelected && (
                                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-600 text-white">
                                            <Check size={13} />
                                        </span>
                                    )}
                                </button>

                                <div className="flex shrink-0 items-center gap-1">
                                    <button
                                        type="button"
                                        onClick={() => openRenameModal(page)}
                                        title={`Rename ${page.name}`}
                                        aria-label={`Rename ${page.name}`}
                                        className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-orange-100 hover:text-orange-600 cursor-pointer"
                                    >
                                        <Pencil size={14} />
                                    </button>

                                    {!isHomePage && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setDeletingPage(page);
                                                setShowDeleteModal(true);
                                            }}
                                            title={`Delete ${page.name}`}
                                            aria-label={`Delete ${page.name}`}
                                            className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-red-100 hover:text-red-600 cursor-pointer"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    )}
                                </div>


                                {showDeleteModal && deletingPage && (
                                    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/40 p-4">
                                        <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl">

                                            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-600">
                                                <Trash2 size={20} />
                                            </div>

                                            <h3 className="mt-4 text-sm font-bold text-gray-900">
                                                Delete "{deletingPage.name}"?
                                            </h3>

                                            <p className="mt-2 text-xs leading-5 text-gray-500">
                                                This page will be permanently removed from your website.
                                                Its sections, content and SEO settings will also be deleted.
                                                This action cannot be undone.
                                            </p>

                                            <div className="mt-6 flex justify-end gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setShowDeleteModal(false);
                                                        setDeletingPage(null);
                                                    }}
                                                    className="rounded-lg border border-gray-200 px-4 py-2.5 text-xs font-semibold text-gray-600 hover:bg-gray-50 cursor-pointer"
                                                >
                                                    Cancel
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={handleDelete}
                                                    className="rounded-lg bg-red-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
                                                >
                                                    Delete Page
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                )}

                            </div>
                        );
                    })}
                </div>
            ) : (
                <div className="rounded-xl border border-dashed border-gray-200 p-6 text-center">
                    <FileText size={24} className="mx-auto text-gray-300" />
                    <p className="mt-2 text-xs font-semibold text-gray-700">
                        No pages available
                    </p>
                </div>
            )}

            {showModal && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4">
                    <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl">

                        <div className="mb-5 flex items-center justify-between">
                            <div>
                                <h3 className="text-sm font-bold text-gray-900">
                                    {isEditing ? "Rename Page" : "Create New Page"}
                                </h3>
                                <p className="mt-1 text-[11px] text-gray-400">
                                    {isEditing
                                        ? "Update your page name and URL."
                                        : "Add a page to your website."}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={closeModal}
                                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700 cursor-pointer"
                            >
                                <X size={17} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                                    Page Name
                                </label>
                                <input
                                    type="text"
                                    value={pageName}
                                    onChange={(e) => handleNameChange(e.target.value)}
                                    placeholder="e.g. About Us"
                                    autoFocus
                                    className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-xs outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                                />
                            </div>

                            <div>
                                <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                                    URL Slug
                                </label>

                                <div className="flex items-center overflow-hidden rounded-lg border border-gray-200 focus-within:border-orange-500 focus-within:ring-2 focus-within:ring-orange-100">
                                    <span className="border-r border-gray-200 bg-gray-50 px-3 py-2.5 text-xs text-gray-400">
                                        /
                                    </span>
                                    <input
                                        type="text"
                                        value={pageSlug}
                                        disabled={editingPage?.slug === "/"}
                                        onChange={(e) => {
                                            setPageSlug(e.target.value);
                                            setError("");
                                        }}
                                        placeholder="about-us"
                                        className="min-w-0 flex-1 px-3 py-2.5 text-xs outline-none disabled:bg-gray-50 disabled:text-gray-400"
                                    />
                                </div>

                                {editingPage?.slug === "/" ? (
                                    <p className="mt-1.5 text-[10px] text-gray-400">
                                        The homepage URL cannot be changed.
                                    </p>
                                ) : (
                                    <p className="mt-1.5 text-[10px] text-gray-400">
                                        Example: yourdomain.com/about-us
                                    </p>
                                )}
                            </div>

                            {error && (
                                <p className="text-[11px] font-medium text-red-600">
                                    {error}
                                </p>
                            )}

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    className="rounded-lg border border-gray-200 px-4 py-2.5 text-xs font-semibold text-gray-600 hover:bg-gray-50 cursor-pointer"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="rounded-lg bg-orange-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-orange-700 cursor-pointer"
                                >
                                    {isEditing ? "Save Changes" : "Create Page"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
