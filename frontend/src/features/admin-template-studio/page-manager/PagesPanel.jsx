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
        <div className="flex h-full min-h-0 flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 px-3 py-2">
                <div>
                    <p className="text-[11px] font-bold text-slate-800">Website Pages</p>
                    <p className="text-[10px] text-slate-400">
                        {pages.length} {pages.length === 1 ? "Page" : "Pages"}
                    </p>
                </div>
                <button
                    type="button"
                    onClick={onOpenMultiPageOverview}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] font-semibold text-slate-600 transition hover:border-orange-200 hover:bg-orange-50 hover:text-[#EA580C]"
                >
                    <LayoutGrid size={12} />
                    Site Map
                </button>
            </div>

            <div className="studio-canvas-scroll min-h-0 flex-1 overflow-y-auto p-2.5">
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
                )}
            </div>
        </div>
    );
}
