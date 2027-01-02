// src/features/admin-template-studio/services/studioService.js

import { apiFetch } from "../../../utils/api";

export async function listStudioTemplates({
    search = "",
    status = "all",
    category = "all",
    sort = "updated_desc",
    page = 1,
    limit = 30,
} = {}) {
    const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
    });
    if (search.trim()) params.set("search", search.trim());
    if (status && status !== "all") params.set("status", status);
    if (category && category !== "all") params.set("category", category);
    if (sort) params.set("sort", sort);

    const res = await apiFetch(`/admin/templates?${params.toString()}`);
    return res;
}

export async function loadTemplateForStudio(templateId) {
    const res = await apiFetch(`/admin/templates/${encodeURIComponent(templateId)}`);
    return res?.data || null;
}

export async function createStudioTemplate(payload) {
    const res = await apiFetch("/admin/templates", {
        method: "POST",
        body: payload,
    });
    return res?.data || null;
}

export async function saveStudioTemplateDraft(templateId, payload) {
    const res = await apiFetch(`/admin/templates/${encodeURIComponent(templateId)}/draft`, {
        method: "PATCH",
        body: payload,
    });
    return res?.data || null;
}

export async function updateStudioTemplateMetadata(templateId, payload) {
    const res = await apiFetch(`/admin/templates/${encodeURIComponent(templateId)}`, {
        method: "PUT",
        body: payload,
    });
    return res?.data || null;
}

export async function duplicateStudioTemplate(templateId, payload = {}) {
    const res = await apiFetch(`/admin/templates/${encodeURIComponent(templateId)}/duplicate`, {
        method: "POST",
        body: payload,
    });
    return res?.data || null;
}

export async function archiveStudioTemplate(templateId) {
    const res = await apiFetch(`/admin/templates/${encodeURIComponent(templateId)}/archive`, {
        method: "POST",
    });
    return res?.data || null;
}

export async function restoreArchivedStudioTemplate(templateId) {
    const res = await apiFetch(`/admin/templates/${encodeURIComponent(templateId)}/restore-archive`, {
        method: "POST",
    });
    return res?.data || null;
}

export async function getStudioTemplatePreview(templateId, revision = null) {
    const qs =
        revision !== null && revision !== undefined
            ? `?revision=${encodeURIComponent(revision)}`
            : "";
    const res = await apiFetch(`/admin/templates/${encodeURIComponent(templateId)}/preview${qs}`);
    return res?.data || null;
}

export async function getTemplateAuditLogs(templateId, { page = 1, limit = 50 } = {}) {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    const res = await apiFetch(
        `/admin/templates/${encodeURIComponent(templateId)}/audit-logs?${params.toString()}`
    );
    return res || { logs: [] };
}
