// tests/phase5.test.js
//
// Phase 5 — Template Lifecycle, Versioning, Concurrency, Audit Logs & Publishing Integrity.

const assert = require("node:assert/strict");
const mongoose = require("mongoose");

process.env.JWT_SECRET = "phase5-test-secret-phase5-test-secret";

const Template = require("../models/Template");
const TemplateRevision = require("../models/TemplateRevision");
const TemplateAuditLog = require("../models/TemplateAuditLog");
const TemplatePurchase = require("../models/TemplatePurchase");
const StoreConfig = require("../models/StoreConfig");
const adminTemplateService = require("../services/adminTemplateService");
const templateService = require("../services/templateService");
const { requirePermission } = require("../middleware/authMiddleware");

const oid = () => new mongoose.Types.ObjectId();

function installInMemoryTemplateDb() {
    const templates = [];
    const revisions = [];
    const auditLogs = [];

    const matchQuery = (doc, filter = {}) => {
        for (const [k, v] of Object.entries(filter)) {
            if (k === "$or") {
                if (!v.some((sub) => matchQuery(doc, sub))) return false;
                continue;
            }
            if (k === "$and") {
                if (!v.every((sub) => matchQuery(doc, sub))) return false;
                continue;
            }
            if (v && typeof v === "object" && !Array.isArray(v)) {
                if ("$nin" in v && v.$nin.includes(doc[k])) return false;
                if ("$in" in v && !v.$in.includes(doc[k])) return false;
                if ("$ne" in v && doc[k] === v.$ne) return false;
                continue;
            }
            if (v instanceof RegExp) {
                if (!v.test(String(doc[k] || ""))) return false;
                continue;
            }
            if (String(doc[k]) !== String(v)) return false;
        }
        return true;
    };

    const wrap = (rows, single = false) => {
        let cur = single ? rows : [...rows];
        const q = {
            sort(spec = {}) {
                if (!single && Array.isArray(cur)) {
                    const [field, dir] = Object.entries(spec)[0] || [];
                    if (field) {
                        cur.sort((a, b) => {
                            const av = a[field] instanceof Date ? a[field].getTime() : a[field];
                            const bv = b[field] instanceof Date ? b[field].getTime() : b[field];
                            if (av === bv) return 0;
                            return (av > bv ? 1 : -1) * (dir < 0 ? -1 : 1);
                        });
                    }
                }
                return q;
            },
            skip(n = 0) {
                if (!single && Array.isArray(cur)) cur = cur.slice(n);
                return q;
            },
            limit(n = 50) {
                if (!single && Array.isArray(cur)) cur = cur.slice(0, n);
                return q;
            },
            select() {
                return q;
            },
            lean() {
                return q;
            },
            then(res, rej) {
                return Promise.resolve(cur).then(res, rej);
            },
            catch(rej) {
                return Promise.resolve(cur).catch(rej);
            },
        };
        return q;
    };

    const attachMethods = (doc) => ({
        ...doc,
        markModified() {},
        toObject() {
            const copy = { ...this };
            delete copy.save;
            delete copy.markModified;
            delete copy.toObject;
            return JSON.parse(JSON.stringify(copy));
        },
        async save() {
            this.updatedAt = new Date();
            const idx = templates.findIndex((t) => String(t._id) === String(this._id));
            if (idx >= 0) templates[idx] = this;
            return this;
        },
    });

    Template.create = async (data) => {
        const now = new Date();
        const doc = attachMethods({
            _id: oid(),
            createdAt: now,
            updatedAt: now,
            ...JSON.parse(JSON.stringify(data)),
        });
        templates.push(doc);
        return doc;
    };
    Template.find = (f = {}) => wrap(templates.filter((t) => matchQuery(t, f)), false);
    Template.findOne = (f = {}) => wrap(templates.find((t) => matchQuery(t, f)) || null, true);
    Template.findById = (id) => wrap(templates.find((t) => String(t._id) === String(id)) || null, true);
    Template.countDocuments = async (f = {}) => templates.filter((t) => matchQuery(t, f)).length;
    Template.distinct = async (field, f = {}) =>
        Array.from(new Set(templates.filter((t) => matchQuery(t, f)).map((t) => t[field]).filter(Boolean)));
    Template.findOneAndUpdate = async (f, update) => {
        const idx = templates.findIndex((t) => matchQuery(t, f));
        if (idx < 0) return null;
        const next = attachMethods({ ...templates[idx] });
        if (update.$set) Object.assign(next, JSON.parse(JSON.stringify(update.$set)));
        if (update.$inc) {
            for (const [k, v] of Object.entries(update.$inc)) {
                next[k] = Number(next[k] || 0) + Number(v);
            }
        }
        next.updatedAt = new Date();
        templates[idx] = next;
        return next;
    };
    Template.deleteOne = async (f) => {
        const idx = templates.findIndex((t) => matchQuery(t, f));
        if (idx >= 0) templates.splice(idx, 1);
    };

    TemplateRevision.create = async (data) => {
        const dup = revisions.find(
            (r) => String(r.templateId) === String(data.templateId) && r.revisionNumber === data.revisionNumber
        );
        if (dup) throw new Error("Duplicate revision number");
        const rev = {
            _id: oid(),
            createdAt: new Date(),
            ...JSON.parse(JSON.stringify(data)),
        };
        revisions.push(rev);
        return rev;
    };
    TemplateRevision.find = (f = {}) => wrap(revisions.filter((r) => matchQuery(r, f)), false);
    TemplateRevision.findOne = (f = {}) => {
        const rows = revisions.filter((r) => matchQuery(r, f));
        return wrap(rows, false);
    };
    // Override findOne so `.sort().select().lean()` returns single item like Mongoose
    TemplateRevision.findOne = (f = {}) => {
        let rows = revisions.filter((r) => matchQuery(r, f));
        const q = {
            sort(spec = {}) {
                const [field, dir] = Object.entries(spec)[0] || [];
                if (field) {
                    rows = [...rows].sort((a, b) => (a[field] > b[field] ? 1 : -1) * (dir < 0 ? -1 : 1));
                }
                return q;
            },
            select() {
                return q;
            },
            lean() {
                return q;
            },
            then(res, rej) {
                return Promise.resolve(rows[0] || null).then(res, rej);
            },
        };
        return q;
    };
    TemplateRevision.countDocuments = async (f = {}) => revisions.filter((r) => matchQuery(r, f)).length;
    TemplateRevision.deleteOne = async (f = {}) => {
        const idx = revisions.findIndex((r) => matchQuery(r, f));
        if (idx >= 0) revisions.splice(idx, 1);
    };
    TemplateRevision.deleteMany = async (f = {}) => {
        for (let i = revisions.length - 1; i >= 0; i--) {
            if (matchQuery(revisions[i], f)) revisions.splice(i, 1);
        }
    };

    TemplateAuditLog.create = async (data) => {
        const entry = { _id: oid(), createdAt: new Date(), ...JSON.parse(JSON.stringify(data)) };
        auditLogs.push(entry);
        return entry;
    };
    TemplateAuditLog.find = (f = {}) => wrap(auditLogs.filter((l) => matchQuery(l, f)), false);
    TemplateAuditLog.countDocuments = async (f = {}) => auditLogs.filter((l) => matchQuery(l, f)).length;

    TemplatePurchase.countDocuments = async () => 0;
    StoreConfig.countDocuments = async () => 0;

    return { templates, revisions, auditLogs };
}

let passed = 0;
const results = [];
async function test(name, fn) {
    try {
        await fn();
        passed += 1;
        results.push(`  ok   ${name}`);
    } catch (err) {
        results.push(`  FAIL ${name}\n       ${err?.stack || err?.message || String(err)}`);
        process.exitCode = 1;
    }
}

(async () => {
    const store = installInMemoryTemplateDb();
    const superAdmin = { id: String(oid()), name: "Root SuperAdmin", email: "root@tandavv.in", role: "superadmin" };

    const samplePages = (headline = "Initial Hero Headline") => [
        {
            id: "home",
            name: "Home",
            slug: "/",
            isHomePage: true,
            showInNav: true,
            sections: [{ id: "grid-1", label: "Catalog Grid", type: "container" }],
            custom: {
                "grid-1": {
                    type: "container",
                    layoutMode: "grid",
                    elements: [{ id: "hd-1", kind: "heading", data: { text: headline } }],
                },
            },
            seo: { title: "Home" },
        },
    ];

    let tplId = "";

    await test("1. Creating a Draft hides unpublished draft config from public marketplace and preview", async () => {
        const created = await adminTemplateService.createTemplate(
            {
                name: "Enterprise Minimal",
                category: "Corporate",
                isPublished: false,
                templateConfig: {
                    storeName: "Enterprise Minimal",
                    pages: samplePages("Draft Headline v1"),
                },
            },
            superAdmin
        );
        tplId = String(created._id);
        assert.equal(created.status, "draft");
        assert.equal(created.isPublished, false);
        assert.equal(created.publishedRevision, null);
        assert.equal(Object.keys(created.templateConfig || {}).length, 0);

        const publicList = await templateService.listMarketplaceTemplates({});
        assert.equal(publicList.data.some((t) => String(t._id) === tplId), false);
        await assert.rejects(() => templateService.getTemplatePreview("enterprise-minimal"), /not found/i);
    });

    await test("2. Draft saves enforce optimistic concurrency and protect existing published versions", async () => {
        const r2 = await adminTemplateService.saveTemplateDraft(
            tplId,
            {
                expectedRevision: 1,
                draftConfig: { storeName: "Enterprise Minimal", pages: samplePages("Draft Headline v2") },
                summary: "Updated hero headline",
            },
            superAdmin
        );
        assert.equal(r2.draftRevision, 2);

        // Concurrent save expecting stale revision 1 must fail with 409
        await assert.rejects(
            () =>
                adminTemplateService.saveTemplateDraft(
                    tplId,
                    {
                        expectedRevision: 1,
                        draftConfig: { storeName: "Stale Clobber", pages: samplePages("Stale!") },
                    },
                    superAdmin
                ),
            (err) => err.status === 409
        );

        // Publish Revision #2 atomically
        const pubRes = await adminTemplateService.publishTemplate(
            tplId,
            { expectedRevision: 2, versionLabel: "1.1.0", summary: "First public release" },
            superAdmin
        );
        assert.equal(pubRes.template.status, "published");
        assert.equal(pubRes.template.publishedRevision, 2);
        assert.equal(pubRes.revision.isImmutable, true);

        // Now save a new Draft v4 while published v2 stays untouched publicly!
        const r4 = await adminTemplateService.saveTemplateDraft(
            tplId,
            {
                expectedRevision: pubRes.template.draftRevision,
                createSnapshot: true,
                draftConfig: { storeName: "Enterprise Minimal", pages: samplePages("Unpublished WIP Headline v4") },
                summary: "WIP header experiment",
            },
            superAdmin
        );
        assert.ok(r4.draftRevision > pubRes.template.publishedRevision);

        const publicPreview = await templateService.getTemplatePreview("enterprise-minimal");
        assert.equal(publicPreview.templateConfig.pages[0].custom["grid-1"].elements[0].data.text, "Draft Headline v2");
    });

    await test("3. Published TemplateRevision schema blocks mutation (immutability)", async () => {
        const publishedDoc = new TemplateRevision({
            templateId: oid(),
            revisionNumber: 1,
            kind: "published",
            isImmutable: true,
            config: { storeName: "Locked Release" },
        });
        publishedDoc.isNew = false;
        let blockedErr = null;
        await publishedDoc.save().catch((err) => {
            blockedErr = err;
        });
        assert.ok(blockedErr && /immutable/i.test(blockedErr.message));
    });

    await test("4. Failed publish rollback leaves existing published version intact", async () => {
        const beforePub = await templateService.getTemplatePreview("enterprise-minimal");
        const beforeRev = store.templates.find((t) => String(t._id) === tplId).publishedRevision;

        await assert.rejects(
            () =>
                adminTemplateService.publishTemplate(
                    tplId,
                    { expectedRevision: 9999, versionLabel: "9.9.9" },
                    superAdmin
                ),
            (err) => err.status === 409
        );

        const afterPub = await templateService.getTemplatePreview("enterprise-minimal");
        const afterTpl = store.templates.find((t) => String(t._id) === tplId);
        assert.equal(afterTpl.publishedRevision, beforeRev);
        assert.equal(
            afterPub.templateConfig.pages[0].custom["grid-1"].elements[0].data.text,
            beforePub.templateConfig.pages[0].custom["grid-1"].elements[0].data.text
        );
    });

    await test("5. Restoring a historical revision creates a new draft revision without mutating published output", async () => {
        const restored = await adminTemplateService.restoreTemplateVersion(tplId, 1, superAdmin);
        assert.equal(restored.restoredRevision.kind, "restore");
        assert.equal(restored.template.draftConfig.pages[0].custom["grid-1"].elements[0].data.text, "Draft Headline v1");

        const livePublic = await templateService.getTemplatePreview("enterprise-minimal");
        assert.equal(livePublic.templateConfig.pages[0].custom["grid-1"].elements[0].data.text, "Draft Headline v2");
    });

    await test("6. Duplicate template regenerates IDs and starts clean Draft; Unpublish & Archive enforce valid transitions", async () => {
        const dup = await adminTemplateService.duplicateTemplate(tplId, { name: "Enterprise Dupe" }, superAdmin);
        assert.equal(dup.status, "draft");
        assert.equal(dup.publishedRevision, null);
        assert.notEqual(String(dup._id), tplId);
        const dupSecId = dup.draftConfig.pages[0].sections[0].id;
        assert.notEqual(dupSecId, "grid-1");

        // Unpublish live template removes from public marketplace while keeping history
        await adminTemplateService.unpublishTemplate(tplId, superAdmin);
        await assert.rejects(() => templateService.getTemplatePreview("enterprise-minimal"), /not found/i);
        const versionsRes = await adminTemplateService.listTemplateVersions(tplId);
        assert.ok(versionsRes.revisions.length >= 3);

        // Archive rejects direct publish until restored from archive
        await adminTemplateService.archiveTemplate(tplId, superAdmin);
        await assert.rejects(
            () => adminTemplateService.publishTemplate(tplId, {}, superAdmin),
            (err) => err.status === 409
        );
        const restoredArch = await adminTemplateService.restoreArchivedTemplate(tplId, superAdmin);
        assert.equal(restoredArch.status, "draft");
    });

    await test("7. Persistent audit log captures full lifecycle trail & RBAC middleware blocks unauthorized roles", async () => {
        const audit = await adminTemplateService.getTemplateAuditLogs(tplId);
        const actions = audit.logs.map((l) => l.action);
        for (const expected of [
            "template_created",
            "draft_saved",
            "template_published",
            "version_restored",
            "template_unpublished",
            "template_archived",
            "template_restored_archive",
        ]) {
            assert.ok(actions.includes(expected), `Missing audit log action: ${expected}`);
        }

        // Verify unauthorized merchant blocked by permission middleware
        const mw = requirePermission("Edit Templates");
        const req = { user: { id: oid(), role: "user", permissions: [] } };
        const res = {
            code: 200,
            body: null,
            status(c) {
                this.code = c;
                return this;
            },
            json(b) {
                this.body = b;
                return this;
            },
        };
        let calledNext = false;
        mw(req, res, () => {
            calledNext = true;
        });
        assert.equal(calledNext, false);
        assert.equal(res.code, 403);
    });

    console.log(results.join("\n"));
    console.log(`\n${passed}/${results.length} Phase 5 backend lifecycle checks passed`);
})();
