// src/features/admin-template-studio/state/studioSaveController.js
//
// Coordinates debounced autosave, manual saves, optimistic revision concurrency,
// sequential save serialization, and stale-response protection so older async saves
// can never clobber newer local edits or mark newer unsaved edits as clean.

export class StudioSaveCoordinator {
    constructor({ draftRevision = 1, debounceMs = 2200 } = {}) {
        this.editSequence = 0;
        this.draftRevision = Number(draftRevision || 1);
        this.debounceMs = debounceMs;
        this.inFlight = false;
        this.queuedSave = null;
        this.timer = null;
        this.state = "saved"; // saved | unsaved | saving | failed
        this.lastError = "";
        this.lastSavedAt = null;
    }

    setRevision(rev) {
        if (Number.isFinite(Number(rev)) && Number(rev) >= 1) {
            this.draftRevision = Number(rev);
        }
    }

    markSaved(rev) {
        this.clearTimer();
        if (rev !== undefined) this.setRevision(rev);
        this.state = "saved";
        this.lastError = "";
        this.lastSavedAt = new Date().toISOString();
    }

    clearTimer() {
        if (this.timer) {
            clearTimeout(this.timer);
            this.timer = null;
        }
    }

    markEdited(triggerFn) {
        this.editSequence += 1;
        this.state = "unsaved";
        this.lastError = "";
        this.clearTimer();
        if (typeof triggerFn === "function") {
            this.timer = setTimeout(() => {
                this.timer = null;
                triggerFn();
            }, this.debounceMs);
        }
        return this.editSequence;
    }

    async executeSave({ getPayload, saveFn, isAutosave = false, createSnapshot = false, summary = "" }) {
        this.clearTimer();
        if (this.inFlight) {
            this.queuedSave = { getPayload, saveFn, isAutosave: isAutosave && !createSnapshot, createSnapshot, summary };
            return { ok: true, queued: true, state: this.state };
        }

        const seqAtStart = this.editSequence;
        const expectedRevision = this.draftRevision;
        this.inFlight = true;
        this.state = "saving";
        this.lastError = "";

        try {
            const basePayload = getPayload();
            const updated = await saveFn({
                ...basePayload,
                expectedRevision,
                isAutosave,
                createSnapshot,
                summary,
            });

            if (updated?.draftRevision !== undefined) {
                this.setRevision(updated.draftRevision);
            } else {
                this.setRevision(expectedRevision + 1);
            }

            const newerEditHappened = this.editSequence > seqAtStart;
            if (newerEditHappened) {
                this.state = "unsaved";
            } else {
                this.state = "saved";
                this.lastSavedAt = new Date().toISOString();
            }

            return {
                ok: true,
                updated,
                dirty: newerEditHappened,
                state: this.state,
                draftRevision: this.draftRevision,
            };
        } catch (err) {
            this.state = "failed";
            this.lastError = err?.message || "Failed to save draft.";
            return {
                ok: false,
                dirty: true,
                state: "failed",
                error: this.lastError,
            };
        } finally {
            this.inFlight = false;
            if (this.queuedSave && this.state !== "failed") {
                const next = this.queuedSave;
                this.queuedSave = null;
                // Trigger queued follow-up save outside synchronous lock
                await this.executeSave(next);
            } else {
                this.queuedSave = null;
            }
        }
    }
}
