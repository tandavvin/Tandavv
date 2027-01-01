// src/features/admin-template-studio/page-manager/PagesPanel.jsx

import { useState } from "react";
import { LayoutGrid } from "lucide-react";
import PageList from "./PageList";
import PageSettings from "./PageSettings";

export default function PagesPanel({
    pages = [],
    selectedPageId,
    onSelectPage,
    onAddPage,
    onRenamePage,
    onUpdatePageSlug,
    onDuplicatePage,
    onDeletePage,
    onSetHomepage,
    onReorderPage,
    onTogglePageNav,
    onUpdatePageSeo,
    onPreviewPage,
    onOpenNavigator,
    onOpenMultiPageOverview,
}) {
    const [settingsPageId, setSettingsPageId] = useState(null);
    const settingsPage = settingsPageId
        ? pages.find((p) => p.id === settingsPageId) || null
        : null;

    return (
        <div className="animate-fadeIn flex h-full min-h-0 flex-col">
            <div className="min-h-0 flex-1 overflow-y-auto p-4 [scrollbar-width:thin] [scrollbar-color:#d1d5db_transparent]">
                {settingsPage ? (
                    <PageSettings
                        key={settingsPage.id}
                        page={settingsPage}
                        onBack={() => setSettingsPageId(null)}
                        onRename={onRenamePage}
                        onUpdateSlug={onUpdatePageSlug}
                        onSetHomepage={onSetHomepage}
                        onToggleNav={onTogglePageNav}
                        onUpdateSeo={onUpdatePageSeo}
                    />
                ) : (
                    <div className="space-y-4">
                        <div className="flex items-start justify-between gap-2">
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
                                onClick={onOpenMultiPageOverview}
                                title="View multi-page site map"
                                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-gray-200 bg-gray-50 px-2 py-1 text-[10px] font-semibold text-gray-600 transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-600"
                            >
                                <LayoutGrid size={12} />
                                Site Map
                            </button>
                        </div>

                        <PageList
                            pages={pages}
                            selectedPageId={selectedPageId}
                            onSelectPage={onSelectPage}
                            onAddPage={onAddPage}
                            onRenamePage={onRenamePage}
                            onUpdatePageSlug={onUpdatePageSlug}
                            onDuplicatePage={onDuplicatePage}
                            onDeletePage={onDeletePage}
                            onSetHomepage={onSetHomepage}
                            onReorderPage={onReorderPage}
                            onTogglePageNav={onTogglePageNav}
                            onOpenSettings={(pid) => setSettingsPageId(pid)}
                            onOpenNavigator={onOpenNavigator}
                            onPreviewPage={onPreviewPage}
                        />
                    </div>
                )}
            </div>
        </div>
    );
}
