// pages/BusinessDashboard/Team/EditMember.jsx

import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Eye, EyeOff, Lock, Save, Trash2 } from "lucide-react";
import { apiFetch } from "../../../utils/api";
import TeamPermissionMatrix from "../../../components/BusinessDashboard/TeamPermissionMatrix";
import {
  FALLBACK_PERMISSION_CATALOG,
  FALLBACK_ROLE_PERMISSIONS,
} from "../../../utils/teamRbac";

export default function EditMember() {
  const { id: memberId } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryStoreId = searchParams.get("storeId") || "";

  const [storeId, setStoreId] = useState(queryStoreId);
  const [isMerchantOwner, setIsMerchantOwner] = useState(true);
  const [memberInfo, setMemberInfo] = useState(null);
  const [rbacMeta, setRbacMeta] = useState({
    rolePermissions: FALLBACK_ROLE_PERMISSIONS,
    permissionCatalog: FALLBACK_PERMISSION_CATALOG,
  });

  const [name, setName] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState("employee");
  const [status, setStatus] = useState("active");
  const [permissions, setPermissions] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadMember() {
      try {
        let resolvedStoreId = queryStoreId;
        if (!resolvedStoreId) {
          const cfg = await apiFetch("/config");
          resolvedStoreId = cfg?.data?._id ? String(cfg.data._id) : "";
        }
        if (!resolvedStoreId) {
          throw new Error("Store ID is required.");
        }
        if (!active) return;
        setStoreId(resolvedStoreId);

        const res = await apiFetch(
          `/team/${encodeURIComponent(memberId)}?storeId=${encodeURIComponent(resolvedStoreId)}`
        );
        if (!active) return;

        const m = res?.data;
        const mMeta = res?.meta || {};
        setMemberInfo(m);
        setIsMerchantOwner(Boolean(mMeta.isOwner));
        if (mMeta.rolePermissions || mMeta.permissionCatalog) {
          setRbacMeta({
            rolePermissions: mMeta.rolePermissions || FALLBACK_ROLE_PERMISSIONS,
            permissionCatalog: mMeta.permissionCatalog || FALLBACK_PERMISSION_CATALOG,
          });
        }

        setName(m?.userId?.name || "");
        setRole(m?.role || "employee");
        setStatus(m?.status === "deactivated" ? "deactivated" : "active");
        setPermissions(m?.effectivePermissions || m?.permissions || []);
      } catch (err) {
        if (!active) return;
        setError(err.message || "Failed to load team member details.");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadMember();
    return () => {
      active = false;
    };
  }, [memberId, queryStoreId]);

  const handleRoleChange = (nextRole) => {
    setRole(nextRole);
    const defaults =
      rbacMeta.rolePermissions?.[nextRole] || FALLBACK_ROLE_PERMISSIONS[nextRole] || [];
    setPermissions([...defaults]);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!isMerchantOwner || !storeId) return;

    setSaving(true);
    setError("");

    try {
      const payload = {
        storeId,
        role,
        status,
        permissions,
      };
      if (name.trim()) payload.name = name.trim();
      if (newPassword.trim()) payload.password = newPassword;

      await apiFetch(`/team/${encodeURIComponent(memberId)}`, {
        method: "PUT",
        body: payload,
      });
      navigate("/dashboard/team");
    } catch (err) {
      setError(err.message || "Failed to save member authorizations.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!isMerchantOwner || !storeId) return;
    if (!window.confirm("Remove this team member permanently?")) return;

    setRemoving(true);
    setError("");
    try {
      await apiFetch(
        `/team/${encodeURIComponent(memberId)}?storeId=${encodeURIComponent(storeId)}`,
        { method: "DELETE" }
      );
      navigate("/dashboard/team");
    } catch (err) {
      setError(err.message || "Failed to remove member.");
    } finally {
      setRemoving(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center text-xs text-gray-500">
        Loading team member...
      </div>
    );
  }

  if (!isMerchantOwner) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-xs text-amber-900">
        <div className="flex items-center gap-2 font-bold">
          <Lock size={16} />
          Authorization Modification Restricted
        </div>
        <p className="mt-2">
          Only the business merchant (store owner) can modify team roles or RBAC authorizations.
        </p>
        <Link
          to="/dashboard/team"
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 font-semibold text-gray-800 shadow-xs"
        >
          <ArrowLeft size={14} />
          Back to Team
        </Link>
      </div>
    );
  }

  const isMerchantManagedUser = Boolean(memberInfo?.userId?.createdByMerchantId);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link
          to="/dashboard/team"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-orange-600"
        >
          <ArrowLeft size={14} />
          Back to Team Management
        </Link>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-gray-900">
          Edit Member Authorizations
        </h1>
        <p className="mt-1 text-xs text-gray-500">
          {memberInfo?.userId?.email} · Customize role and granular RBAC permissions.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="space-y-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-xs"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-gray-800">
              Full Name
            </label>
            <input
              type="text"
              value={name}
              disabled={!isMerchantManagedUser}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-xs outline-none focus:border-orange-500 disabled:bg-gray-100 disabled:text-gray-500"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-gray-800">
              Membership Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-xs font-medium text-gray-800 outline-none focus:border-orange-500"
            >
              <option value="active">Active (Can Access Store)</option>
              <option value="deactivated">Deactivated (Access Revoked)</option>
            </select>
          </div>
        </div>

        {isMerchantManagedUser && (
          <div>
            <label className="mb-1.5 block text-xs font-bold text-gray-800">
              Reset Password (optional)
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Leave blank to keep existing password"
                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 pr-10 text-xs outline-none focus:border-orange-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>
        )}

        <TeamPermissionMatrix
          role={role}
          onRoleChange={handleRoleChange}
          selectedPermissions={permissions}
          onPermissionsChange={setPermissions}
          rolePermissionsMap={rbacMeta.rolePermissions}
          permissionCatalog={rbacMeta.permissionCatalog}
        />

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
          <button
            type="button"
            disabled={removing}
            onClick={handleDelete}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-4 py-2.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
          >
            <Trash2 size={14} />
            {removing ? "Removing..." : "Remove Member"}
          </button>

          <div className="flex items-center gap-3">
            <Link
              to="/dashboard/team"
              className="rounded-xl border border-gray-200 px-4 py-2.5 text-xs font-semibold text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-orange-700 disabled:opacity-60"
            >
              <Save size={15} />
              {saving ? "Saving..." : "Save Authorizations"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
