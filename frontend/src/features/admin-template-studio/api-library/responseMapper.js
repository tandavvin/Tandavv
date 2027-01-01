// src/features/admin-template-studio/api-library/responseMapper.js

function getByPath(obj, dotPath) {
    if (!obj || !dotPath) return undefined;
    const normalized = String(dotPath).replace(/\[(\d+)\]/g, ".$1");
    return normalized
        .split(".")
        .filter(Boolean)
        .reduce((acc, part) => (acc != null ? acc[part] : undefined), obj);
}

/**
 * Resolve mapped field values from an API sample/response payload into component props.
 */
export function mapResponseToBindings(payload, mappings = {}) {
    if (!payload || typeof payload !== "object") return {};
    const resolved = {};
    for (const [targetProp, sourcePath] of Object.entries(mappings)) {
        const val = getByPath(payload, sourcePath);
        if (val !== undefined) {
            resolved[targetProp] = val;
        }
    }
    return resolved;
}
