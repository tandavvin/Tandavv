// pages/BusinessDashboard/Team/InviteMember.jsx

import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Eye, EyeOff, Lock, UserPlus } from "lucide-react";
import { apiFetch } from "../../../utils/api";
import TeamPermissionMatrix from "../../../components/BusinessDashboard/TeamPermissionMatrix";
import {
  FALLBACK_PERMISSION_CATALOG,
  FALLBACK_ROLE_PERMISSIONS,
} from "../../../utils/teamRbac";

export default function InviteMember() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialStoreId = searchParams.get("storeId") || "";

  const [stores, setStores] = useState([]);
  const [storeId, setStoreId] = useState(initialStoreId);
  const [rbacMeta, setRbacMeta] = useState({
    rolePermissions: FALLBACK_ROLE_PERMISSIONS,
    permissionCatalog: FALLBACK_PERMISSION_CATALOG,
  });

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState("employee");
  const [permissions, setPermissions] = useState(FALLBACK_ROLE_PERMISSIONS.employee);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch("/config/all?summary=1"),
      apiFetch("/team/meta").catch(() => null),
    ])
      .then(([storesRes, metaRes]) => {
        if (!active) return;
        const ownedList = (Array.isArray(storesRes?.data) ? storesRes.data : []).filter(
          (s) => s.isStoreOwner !== false
        );
        setStores(ownedList);

        if (metaRes?.data) {
          setRbacMeta(metaRes.data);
          const defaultRolePerms = metaRes.data.rolePermissions?.employee;
          if (Array.isArray(defaultRolePerms)) {
            setPermissions([...defaultRolePerms]);
          }
        }

        if (ownedList.length > 0) {
          const matched = ownedList.find((s) => String(s._id) === String(initialStoreId));
          const chosen = matched || ownedList.find((s) => s.isPrimary) || ownedList[0];
          setStoreId(String(chosen._id));
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || "Failed to load merchant stores.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [initialStoreId]);

  const handleRoleChange = (nextRole) => {
    setRole(nextRole);
    const defaults =
      rbacMeta.rolePermissions?.[nextRole] || FALLBACK_ROLE_PERMISSIONS[nextRole] || [];
    setPermissions([...defaults]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!storeId) {
      setError("Please select a business store.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      await apiFetch("/team/invite", {
        method: "POST",
        body: {
          storeId,
          name: name.trim(),
          email: email.trim(),
          password,
          role,
          permissions,
        },
      });
      navigate("/dashboard/team");
    } catch (err) {
      setError(err.message || "Failed to create team member.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center text-xs text-gray-500">
        Loading RBAC settings...
      </div>
    );
  }

  if (stores.length === 0) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-xs text-amber-900">
        <div className="flex items-center gap-2 font-bold">
          <Lock size={16} />
          Merchant Access Required
        </div>
        <p className="mt-2">
          Only a business merchant who owns a storefront can create team members or grant RBAC authorizations.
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

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Link
            to="/dashboard/team"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-orange-600"
          >
            <ArrowLeft size={14} />
            Back to Team Management
          </Link>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-gray-900">
            Create Team Member
          </h1>
          <p className="mt-1 text-xs text-gray-500">
            Add an employee login for your business and configure their RBAC permissions.
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-xs"
      >
        {stores.length > 1 && (
          <div>
            <label className="mb-1.5 block text-xs font-bold text-gray-800">
              Business Storefront
            </label>
            <select
              value={storeId}
              onChange={(e) => setStoreId(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-xs font-medium text-gray-800 outline-none focus:border-orange-500"
            >
              {stores.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.storeName}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-gray-800">
              Full Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Riya Sharma"
              className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-xs outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-gray-800">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="employee@yourbusiness.com"
              className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-xs outline-none focus:border-orange-500"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-bold text-gray-800">
            Login Password
          </label>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters (used to sign in to dashboard)"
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
          <p className="mt-1 text-[11px] text-gray-500">
            If the email is already a Tandavv user, their existing account will be linked with your store permissions.
          </p>
        </div>

        <TeamPermissionMatrix
          role={role}
          onRoleChange={handleRoleChange}
          selectedPermissions={permissions}
          onPermissionsChange={setPermissions}
          rolePermissionsMap={rbacMeta.rolePermissions}
          permissionCatalog={rbacMeta.permissionCatalog}
        />

        <div className="flex items-center justify-end gap-3 border-t border-gray-100 pt-4">
          <Link
            to="/dashboard/team"
            className="rounded-xl border border-gray-200 px-4 py-2.5 text-xs font-semibold text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-orange-700 disabled:opacity-60"
          >
            <UserPlus size={15} />
            {submitting ? "Creating Member..." : "Create Team Member"}
          </button>
        </div>
      </form>
    </div>
  );
}
