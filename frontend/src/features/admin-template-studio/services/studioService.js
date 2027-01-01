// src/features/admin-template-studio/services/studioService.js

import { apiFetch } from "../../../utils/api";

export async function listStudioTemplates({ search = "", page = 1, limit = 20 } = {}) {
    const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
    });
    if (search.trim()) {
        params.set("search", search.trim());
    }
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
    const res = await apiFetch(`/admin/templates/${encodeURIComponent(templateId)}`, {
        method: "PUT",
        body: payload,
    });
    return res?.data || null;
}
