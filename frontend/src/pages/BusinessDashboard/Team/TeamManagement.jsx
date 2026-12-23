// pages/BusinessDashboard/Team/TeamManagement.jsx

import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  UserPlus,
  ShieldCheck,
  History,
  Trash2,
  Pencil,
  Lock,
  Crown,
  Users,
  AlertCircle,
} from "lucide-react";
import { apiFetch } from "../../../utils/api";

const STATUS_BADGE = {
  active: "border-emerald-200 bg-emerald-50 text-emerald-700",
  pending: "border-amber-200 bg-amber-50 text-amber-700",
  deactivated: "border-rose-200 bg-rose-50 text-rose-700",
};

export default function TeamManagement() {
  const [stores, setStores] = useState([]);
  const [selectedStoreId, setSelectedStoreId] = useState("");
  const [members, setMembers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [meta, setMeta] = useState(null);
  const [activeTab, setActiveTab] = useState("members");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState("");

  useEffect(() => {
    let active = true;
    apiFetch("/config/all?summary=1")
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res?.data) ? res.data : [];
        setStores(list);
        if (list.length > 0) {
          const primary = list.find((s) => s.isPrimary) || list[0];
          setSelectedStoreId(String(primary._id));
        } else {
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || "Failed to load business storefronts.");
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const loadTeamData = useCallback(async (storeId) => {
    if (!storeId) return;
    setLoading(true);
    setError("");
    try {
      const [membersRes, logsRes] = await Promise.all([
        apiFetch(`/team?storeId=${encodeURIComponent(storeId)}`),
        apiFetch(`/team/logs?storeId=${encodeURIComponent(storeId)}`).catch(() => ({
          data: [],
        })),
      ]);
      setMembers(Array.isArray(membersRes?.data) ? membersRes.data : []);
      setMeta(membersRes?.meta || null);
      setLogs(Array.isArray(logsRes?.data) ? logsRes.data : []);
    } catch (err) {
      setError(err.message || "Failed to load team members.");
      setMembers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!selectedStoreId) return;
    let active = true;

    Promise.all([
      apiFetch(`/team?storeId=${encodeURIComponent(selectedStoreId)}`),
      apiFetch(`/team/logs?storeId=${encodeURIComponent(selectedStoreId)}`).catch(() => ({
        data: [],
      })),
    ])
      .then(([membersRes, logsRes]) => {
        if (!active) return;
        setMembers(Array.isArray(membersRes?.data) ? membersRes.data : []);
        setMeta(membersRes?.meta || null);
        setLogs(Array.isArray(logsRes?.data) ? logsRes.data : []);
        setError("");
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || "Failed to load team members.");
        setMembers([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedStoreId]);

  const activeStore = stores.find((s) => String(s._id) === String(selectedStoreId));
  const isMerchantOwner =
    meta?.isOwner ?? (activeStore ? activeStore.isStoreOwner !== false : false);

  const handleRemove = async (member) => {
    if (!isMerchantOwner || !selectedStoreId) return;
    const memberName = member.userId?.name || member.userId?.email || "this member";
    if (!window.confirm(`Remove ${memberName} from ${meta?.storeName || "this business"}?`)) {
      return;
    }

    setDeletingId(member._id);
    setError("");
    try {
      await apiFetch(
        `/team/${encodeURIComponent(member._id)}?storeId=${encodeURIComponent(selectedStoreId)}`,
        { method: "DELETE" }
      );
      await loadTeamData(selectedStoreId);
    } catch (err) {
      setError(err.message || "Failed to remove team member.");
    } finally {
      setDeletingId("");
    }
  };

  if (!loading && stores.length === 0) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center">
        <Users size={28} className="mx-auto text-orange-600" />
        <h2 className="mt-3 text-base font-bold text-gray-900">No Business Website Yet</h2>
        <p className="mt-1 text-xs text-gray-500">
          Select or create a storefront template first before creating team members.
        </p>
        <Link
          to="/dashboard/templates"
          className="mt-4 inline-flex items-center rounded-xl bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-700"
        >
          Browse Templates
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-gray-900">
            Team Management & RBAC
          </h1>
          <p className="mt-1 text-xs text-gray-500">
            Create employees for your business and control exact role-based authorizations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {stores.length > 1 && (
            <select
              value={selectedStoreId}
              onChange={(e) => setSelectedStoreId(e.target.value)}
              className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 outline-none focus:border-orange-500"
            >
              {stores.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.storeName} {s.isStoreOwner === false ? "(Team Access)" : "(Owner)"}
                </option>
              ))}
            </select>
          )}

          {isMerchantOwner ? (
            <Link
              to={`/dashboard/team/invite?storeId=${encodeURIComponent(selectedStoreId)}`}
              className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-orange-700"
            >
              <UserPlus size={15} />
              Create Team Member
            </Link>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-gray-100 px-3 py-2 text-xs font-semibold text-gray-600">
              <Lock size={13} />
              Read-Only Access
            </span>
          )}
        </div>
      </div>

      {!isMerchantOwner && !loading && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <Lock size={16} className="mt-0.5 shrink-0 text-amber-600" />
          <span>
            Only the business merchant (store owner) can add team members or modify RBAC authorizations.
          </span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          <AlertCircle size={15} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Business Merchant Owner Card */}
      {meta?.owner && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-orange-200/80 bg-orange-50/50 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-600 text-white">
              <Crown size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="text-sm font-bold text-gray-900">{meta.owner.name}</p>
                <span className="rounded-full bg-orange-600 px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                  Merchant Owner
                </span>
              </div>
              <p className="text-xs text-gray-500">{meta.owner.email}</p>
            </div>
          </div>
          <p className="text-[11px] font-medium text-gray-600">
            Exclusive authority to create team members & modify RBAC permissions
          </p>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-gray-200">
        <button
          type="button"
          onClick={() => setActiveTab("members")}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-bold transition ${
            activeTab === "members"
              ? "border-orange-600 text-orange-600"
              : "border-transparent text-gray-500 hover:text-gray-800"
          }`}
        >
          <ShieldCheck size={14} />
          Team Members ({members.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("logs")}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-bold transition ${
            activeTab === "logs"
              ? "border-orange-600 text-orange-600"
              : "border-transparent text-gray-500 hover:text-gray-800"
          }`}
        >
          <History size={14} />
          Activity Logs ({logs.length})
        </button>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center text-xs text-gray-500">
          Loading team directory...
        </div>
      ) : activeTab === "members" ? (
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xs">
          {members.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-semibold text-gray-700">No team members yet</p>
              <p className="mt-1 text-xs text-gray-500">
                Create an employee login and assign only the permissions they need for your store.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {members.map((member) => {
                const eff = member.effectivePermissions || member.permissions || [];
                const statusCls =
                  STATUS_BADGE[member.status] || "border-gray-200 bg-gray-50 text-gray-600";
                return (
                  <div
                    key={member._id}
                    className="flex flex-wrap items-center justify-between gap-4 p-4 sm:px-6"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-gray-900">
                          {member.userId?.name || "Team Member"}
                        </p>
                        <span className="rounded-full border border-orange-100 bg-orange-50 px-2.5 py-0.5 text-[10px] font-bold uppercase text-orange-700">
                          {member.role}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold capitalize ${statusCls}`}
                        >
                          {member.status}
                        </span>
                        {member.customPermissionsConfigured && (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                            Custom RBAC
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-gray-500">
                        {member.userId?.email}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {eff.slice(0, 5).map((perm) => (
                          <span
                            key={perm}
                            className="rounded-md bg-gray-100 px-2 py-0.5 text-[10px] font-medium text-gray-600"
                          >
                            {perm}
                          </span>
                        ))}
                        {eff.length > 5 && (
                          <span className="rounded-md bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-gray-700">
                            +{eff.length - 5} more
                          </span>
                        )}
                      </div>
                    </div>

                    {isMerchantOwner && (
                      <div className="flex items-center gap-2">
                        <Link
                          to={`/dashboard/team/${encodeURIComponent(member._id)}/edit?storeId=${encodeURIComponent(selectedStoreId)}`}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 transition hover:border-orange-300 hover:text-orange-600"
                        >
                          <Pencil size={13} />
                          Edit Authorizations
                        </Link>
                        <button
                          type="button"
                          disabled={deletingId === member._id}
                          onClick={() => handleRemove(member)}
                          className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                        >
                          <Trash2 size={13} />
                          {deletingId === member._id ? "Removing..." : "Remove"}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xs">
          {logs.length === 0 ? (
            <p className="p-8 text-center text-xs text-gray-500">
              No team activity recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-gray-100">
              {logs.map((log) => (
                <div
                  key={log._id}
                  className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 text-xs"
                >
                  <div>
                    <span className="font-bold text-gray-900">{log.action}</span>
                    <p className="text-gray-600">{log.description}</p>
                  </div>
                  <div className="text-right text-[11px] text-gray-400">
                    <p>{log.userId?.name || log.userId?.email || "Merchant"}</p>
                    <p>{new Date(log.createdAt).toLocaleString()}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
