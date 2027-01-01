// src/features/admin-template-studio/services/templatePublishService.js

import { apiFetch } from "../../../utils/api";

export async function publishStudioTemplate(
    templateId,
    { isPublished = true, isActive = true } = {}
) {
    const res = await apiFetch(
        `/admin/templates/${encodeURIComponent(templateId)}/status`,
        {
            method: "PATCH",
            body: { isPublished, isActive },
        }
    );
    return res?.data || null;
}
