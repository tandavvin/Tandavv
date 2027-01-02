// src/features/admin-template-studio/api-library/responseMapper.js
//
// Safe declarative response path resolver, collection filtering/sorting/pagination,
// record-level binding mapper, and restricted `{{...}}` template interpolator.
// Never uses eval, Function, or unguarded property access.

const FORBIDDEN_SEGMENTS = new Set(["__proto__", "constructor", "prototype"]);
const SAFE_PATH_PATTERN = /^[a-z0-9_.[\]-]+$/i;
const MUSTACHE_TOKEN = /\{\{\s*([a-z0-9_.[\]-]+)\s*\}\}/gi;

export function isValidBindingPath(rawPath) {
    if (rawPath === undefined || rawPath === null || rawPath === "") return true;
    if (typeof rawPath !== "string") return false;
    const trimmed = rawPath.trim();
    if (!trimmed || trimmed.length > 160) return false;
    if (!SAFE_PATH_PATTERN.test(trimmed)) return false;
    const parts = trimmed.replace(/\[(\d+)\]/g, ".$1").split(".").filter(Boolean);
    return parts.length > 0 && !parts.some((seg) => FORBIDDEN_SEGMENTS.has(seg));
}

export function getByPath(obj, dotPath) {
    if (!obj || typeof obj !== "object" || !dotPath) return undefined;
    if (!isValidBindingPath(dotPath)) return undefined;
    const normalized = String(dotPath).trim().replace(/\[(\d+)\]/g, ".$1");
    const parts = normalized.split(".").filter(Boolean);

    let cursor = obj;
    for (const part of parts) {
        if (FORBIDDEN_SEGMENTS.has(part)) return undefined;
        if (cursor === null || cursor === undefined || typeof cursor !== "object") {
            return undefined;
        }
        if (!Object.prototype.hasOwnProperty.call(cursor, part) && !(Array.isArray(cursor) && /^\d+$/.test(part))) {
            return undefined;
        }
        cursor = cursor[part];
    }
    return cursor;
}

/**
 * Safely interpolate `{{item.name}}`, `{{params.slug}}`, etc. from context.
 * If the entire string is a single token (`{{item.price}}`), preserves original value/type if requested.
 */
export function resolveBindingTemplate(templateValue, context = {}, { preserveSingleType = false } = {}) {
    if (templateValue === null || templateValue === undefined) return templateValue;
    if (typeof templateValue !== "string") return templateValue;
    const trimmed = templateValue.trim();
    if (!trimmed.includes("{{")) return templateValue;

    const singleMatch = trimmed.match(/^\{\{\s*([a-z0-9_.[\]-]+)\s*\}\}$/i);
    if (singleMatch && preserveSingleType) {
        const directVal = getByPath(context, singleMatch[1]);
        return directVal !== undefined ? directVal : "";
    }

    return templateValue.replace(MUSTACHE_TOKEN, (_, tokenPath) => {
        const resolved = getByPath(context, tokenPath);
        if (resolved === undefined || resolved === null) return "";
        if (typeof resolved === "object") return "";
        return String(resolved);
    });
}

/**
 * Resolve mapped field values from an API sample/response payload into component props.
 */
export function mapResponseToBindings(payload, mappings = {}) {
    if (!payload || typeof payload !== "object" || !mappings || typeof mappings !== "object") {
        return {};
    }
    const resolved = {};
    for (const [targetProp, sourcePath] of Object.entries(mappings)) {
        if (!sourcePath || typeof sourcePath !== "string") continue;
        if (sourcePath.includes("{{")) {
            const val = resolveBindingTemplate(sourcePath, payload, { preserveSingleType: true });
            if (val !== undefined && val !== "") resolved[targetProp] = val;
            continue;
        }
        const val = getByPath(payload, sourcePath);
        if (val !== undefined) {
            resolved[targetProp] = val;
        }
    }
    return resolved;
}

function parseNumericPrice(val) {
    if (typeof val === "number" && Number.isFinite(val)) return val;
    if (typeof val === "string") {
        const cleaned = val.replace(/[^0-9.]/g, "");
        const num = Number(cleaned);
        return Number.isFinite(num) ? num : 0;
    }
    return 0;
}

/**
 * Extract an array from a response payload using `dataPath` and apply declarative
 * filtering, searching, sorting, and pagination without executing arbitrary code.
 */
export function resolveCollectionFromResponse(
    payload,
    {
        dataPath = "items",
        category = "",
        search = "",
        sort = "",
        page = 1,
        limit = 0,
    } = {}
) {
    let rawList = [];
    if (Array.isArray(payload)) {
        rawList = payload;
    } else if (payload && typeof payload === "object") {
        const resolved = dataPath ? getByPath(payload, dataPath) : payload.items || payload.data;
        if (Array.isArray(resolved)) {
            rawList = resolved;
        } else if (Array.isArray(payload.items)) {
            rawList = payload.items;
        } else if (Array.isArray(payload.data?.products?.items)) {
            rawList = payload.data.products.items;
        } else if (Array.isArray(payload.data)) {
            rawList = payload.data;
        }
    }

    let list = rawList.filter((item) => item && typeof item === "object");

    if (category && String(category).toLowerCase() !== "all") {
        const catLower = String(category).trim().toLowerCase();
        list = list.filter(
            (item) => String(item.category || "").trim().toLowerCase() === catLower
        );
    }

    if (search && String(search).trim()) {
        const q = String(search).trim().toLowerCase();
        list = list.filter((item) => {
            const hay = `${item.name || item.title || ""} ${item.category || ""} ${
                item.description || ""
            }`.toLowerCase();
            return hay.includes(q);
        });
    }

    if (sort === "price_asc") {
        list = [...list].sort((a, b) => parseNumericPrice(a.price) - parseNumericPrice(b.price));
    } else if (sort === "price_desc") {
        list = [...list].sort((a, b) => parseNumericPrice(b.price) - parseNumericPrice(a.price));
    } else if (sort === "name_asc") {
        list = [...list].sort((a, b) =>
            String(a.name || a.title || "").localeCompare(String(b.name || b.title || ""))
        );
    }

    const total = list.length;
    const safeLimit = Number(limit) > 0 ? Math.max(1, Math.round(Number(limit))) : 0;
    const safePage = Math.max(1, Math.round(Number(page) || 1));
    const totalPages = safeLimit > 0 ? Math.max(1, Math.ceil(total / safeLimit)) : 1;
    const clampedPage = Math.min(safePage, totalPages);

    const pagedItems =
        safeLimit > 0
            ? list.slice((clampedPage - 1) * safeLimit, clampedPage * safeLimit)
            : list;

    return {
        items: pagedItems,
        allFilteredItems: list,
        total,
        page: clampedPage,
        totalPages,
    };
}

/**
 * Resolve field values for a single record in a Repeater collection, applying field mapping
 * (e.g. `{ title: "name", image: "images[0].url", price: "price" }`) cleanly.
 */
export function mapRecordForRepeater(record, mapping = {}, index = 0) {
    if (!record || typeof record !== "object") return { _id: `item-${index}` };
    const mapped = {};
    for (const [targetKey, pathExpr] of Object.entries(mapping || {})) {
        if (!pathExpr) continue;
        const val = pathExpr.includes("{{")
            ? resolveBindingTemplate(pathExpr, { item: record, index }, { preserveSingleType: true })
            : getByPath(record, pathExpr);
        if (val !== undefined) {
            mapped[targetKey] = val;
        }
    }
    return {
        ...record,
        ...mapped,
        _id: mapped._id || record._id || record.id || `item-${index}`,
    };
}
