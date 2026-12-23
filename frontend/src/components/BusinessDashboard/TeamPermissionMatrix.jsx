// components/BusinessDashboard/TeamPermissionMatrix.jsx

import { ShieldCheck, RotateCcw } from "lucide-react";
import {
  FALLBACK_TEAM_ROLES,
  FALLBACK_ROLE_PERMISSIONS,
  FALLBACK_PERMISSION_CATALOG,
} from "../../utils/teamRbac";

export default function TeamPermissionMatrix({
  role,
  onRoleChange,
  selectedPermissions = [],
  onPermissionsChange,
  rolePermissionsMap = FALLBACK_ROLE_PERMISSIONS,
  permissionCatalog = FALLBACK_PERMISSION_CATALOG,
  disabled = false,
}) {
  const permSet = new Set(selectedPermissions);
  const allKeys = permissionCatalog.flatMap((g) => g.permissions.map((p) => p.key));

  const togglePermission = (key) => {
    if (disabled) return;
    const next = new Set(permSet);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    onPermissionsChange(Array.from(next));
  };

  const applyDefaultsForRole = (targetRole) => {
    const defaults = rolePermissionsMap[targetRole] || FALLBACK_ROLE_PERMISSIONS[targetRole] || [];
    onPermissionsChange([...defaults]);
  };

  return (
    <div className="space-y-5">
      <div>
        <label className="mb-2 block text-xs font-bold text-gray-800">
          Assign Role
        </label>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {FALLBACK_TEAM_ROLES.map((item) => {
            const active = role === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={disabled}
                onClick={() => onRoleChange(item.id)}
                className={`rounded-xl border p-3.5 text-left transition ${
                  active
                    ? "border-orange-500 bg-orange-50/70 ring-2 ring-orange-500/20"
                    : "border-gray-200 bg-white hover:border-gray-300"
                } disabled:cursor-not-allowed disabled:opacity-60`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-gray-900">
                    {item.label}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                      active
                        ? "bg-orange-600 text-white"
                        : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    {item.id}
                  </span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-gray-500">
                  {item.summary}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-2xl border border-gray-200 bg-gray-50/70 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 pb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck size={16} className="text-orange-600" />
            <div>
              <h3 className="text-xs font-bold text-gray-900">
                RBAC Authorizations ({selectedPermissions.length}/{allKeys.length} granted)
              </h3>
              <p className="text-[11px] text-gray-500">
                Only you (the merchant owner) can grant or modify these permissions.
              </p>
            </div>
          </div>

          {!disabled && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => applyDefaultsForRole(role)}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-gray-700 hover:bg-gray-50"
              >
                <RotateCcw size={12} />
                Reset to {role} defaults
              </button>
              <button
                type="button"
                onClick={() => onPermissionsChange([])}
                className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-gray-600 hover:bg-gray-50"
              >
                Clear All
              </button>
            </div>
          )}
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {permissionCatalog.map((group) => (
            <div
              key={group.category}
              className="rounded-xl border border-gray-200 bg-white p-3.5"
            >
              <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-gray-500">
                {group.category}
              </p>
              <div className="space-y-2">
                {group.permissions.map((perm) => {
                  const checked = permSet.has(perm.key);
                  return (
                    <label
                      key={perm.key}
                      className={`flex cursor-pointer items-start gap-2.5 rounded-lg p-1.5 text-xs transition ${
                        checked ? "bg-orange-50/50 text-gray-900" : "text-gray-600 hover:bg-gray-50"
                      } ${disabled ? "cursor-not-allowed opacity-70" : ""}`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={disabled}
                        onChange={() => togglePermission(perm.key)}
                        className="mt-0.5 h-3.5 w-3.5 rounded border-gray-300 text-orange-600 focus:ring-orange-500"
                      />
                      <span className="font-medium leading-snug">{perm.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
