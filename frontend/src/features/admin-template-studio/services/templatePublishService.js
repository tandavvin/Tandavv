// src/features/admin-template-studio/services/templatePublishService.js

import { apiFetch } from "../../../utils/api";

export async function publishStudioTemplate(
    templateId,
    { expectedRevision, versionLabel, summary } = {}
) {
    const res = await apiFetch(
        `/admin/templates/${encodeURIComponent(templateId)}/publish`,
        {
            method: "POST",
            body: { expectedRevision, versionLabel, summary },
        }
    );
    return res;
}

export async function unpublishStudioTemplate(templateId) {
    const res = await apiFetch(
        `/admin/templates/${encodeURIComponent(templateId)}/unpublish`,
        {
            method: "POST",
        }
    );
    return res?.data || null;
}

export async function listTemplateVersions(templateId) {
    const res = await apiFetch(
        `/admin/templates/${encodeURIComponent(templateId)}/versions`
    );
    return res || { revisions: [] };
}

export async function createTemplateVersion(templateId, { summary = "", versionLabel = "" } = {}) {
    const res = await apiFetch(
        `/admin/templates/${encodeURIComponent(templateId)}/versions`,
        {
            method: "POST",
            body: { summary, versionLabel },
        }
    );
    return res?.data || null;
}

export async function getTemplateVersion(templateId, revisionNumber) {
    const res = await apiFetch(
        `/admin/templates/${encodeURIComponent(templateId)}/versions/${encodeURIComponent(
            revisionNumber
        )}`
    );
    return res?.data || null;
}

export async function restoreTemplateVersion(templateId, revisionNumber) {
    const res = await apiFetch(
        `/admin/templates/${encodeURIComponent(templateId)}/versions/${encodeURIComponent(
            revisionNumber
        )}/restore`,
        {
            method: "POST",
        }
    );
    return res;
}
