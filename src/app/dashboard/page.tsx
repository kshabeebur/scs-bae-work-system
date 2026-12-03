"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import EmployeeView from "./EmployeeView";
import OwnerView from "./OwnerView";
import {
  Building2,
  KeyRound,
  LogOut,
  UserCircle,
  Users,
  X,
  CheckCircle2,
  UserPlus,
} from "lucide-react";

export interface UserProfile {
  id: string;
  user_id: string;
  full_name: string;
  role: "owner" | "employee";
}

export default function DashboardPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Self Password Modal State
  const [showPassModal, setShowPassModal] = useState(false);
  const [newSelfPassword, setNewSelfPassword] = useState("");
  const [confirmSelfPassword, setConfirmSelfPassword] = useState("");
  const [passStatus, setPassStatus] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [savingPass, setSavingPass] = useState(false);

  // Owner Manage Employees Modal State
  const [showManageModal, setShowManageModal] = useState(false);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [editNames, setEditNames] = useState<Record<string, string>>({});
  const [editPasswords, setEditPasswords] = useState<Record<string, string>>({});
  const [manageStatus, setManageStatus] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [savingUserId, setSavingUserId] = useState<string | null>(null);

  // Add New Employee State
  const [newEmpUserId, setNewEmpUserId] = useState("");
  const [newEmpFullName, setNewEmpFullName] = useState("");
  const [newEmpPassword, setNewEmpPassword] = useState("");
  const [creatingEmp, setCreatingEmp] = useState(false);

  useEffect(() => {
    async function loadUser() {
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        router.replace("/");
        return;
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", session.user.id)
        .single();

      if (error || !data) {
        await supabase.auth.signOut();
        router.replace("/");
        return;
      }

      setProfile(data as UserProfile);
      setLoading(false);
    }

    loadUser();
  }, [router]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.replace("/");
  };

  const openManageEmployees = async () => {
    setManageStatus(null);
    setNewEmpUserId("");
    setNewEmpFullName("");
    setNewEmpPassword("");
    setShowManageModal(true);

    const { data } = await supabase
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: true });

    if (data) {
      const list = data as UserProfile[];
      setAllUsers(list);
      const namesMap: Record<string, string> = {};
      list.forEach((u) => {
        namesMap[u.id] = u.full_name;
      });
      setEditNames(namesMap);
      setEditPasswords({});
    }
  };

  const handleCreateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    setManageStatus(null);
    setCreatingEmp(true);

    const { data: { session } } = await supabase.auth.getSession();

    const res = await fetch("/api/admin/create-user", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session?.access_token}`,
      },
      body: JSON.stringify({
        userId: newEmpUserId,
        fullName: newEmpFullName,
        password: newEmpPassword,
      }),
    });

    const result = await res.json();
    setCreatingEmp(false);

    if (!res.ok) {
      setManageStatus({ type: "error", text: result.error || "Failed to create employee." });
    } else {
      const created: UserProfile = result.profile;
      setAllUsers((prev) => [...prev, created]);
      setEditNames((prev) => ({ ...prev, [created.id]: created.full_name }));
      setNewEmpUserId("");
      setNewEmpFullName("");
      setNewEmpPassword("");
      setManageStatus({
        type: "success",
        text: `Employee ${created.full_name} (${created.user_id}) created! Refresh the dashboard to see their tab.`,
      });
    }
  };

  const handleSelfPasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setPassStatus(null);

    if (newSelfPassword.length < 6) {
      setPassStatus({ type: "error", text: "Password must be at least 6 characters." });
      return;
    }
    if (newSelfPassword !== confirmSelfPassword) {
      setPassStatus({ type: "error", text: "Passwords do not match." });
      return;
    }

    setSavingPass(true);
    const { data: { session } } = await supabase.auth.getSession();

    const res = await fetch("/api/admin/update-user", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session?.access_token}`,
      },
      body: JSON.stringify({
        targetUserId: profile.id,
        newPassword: newSelfPassword,
      }),
    });

    const result = await res.json();
    setSavingPass(false);

    if (!res.ok) {
      setPassStatus({ type: "error", text: result.error || "Failed to update password." });
    } else {
      setPassStatus({ type: "success", text: "Password updated successfully!" });
      setNewSelfPassword("");
      setConfirmSelfPassword("");
    }
  };

  const handleAdminSaveUser = async (targetUser: UserProfile) => {
    setManageStatus(null);
    setSavingUserId(targetUser.id);
    const { data: { session } } = await supabase.auth.getSession();

    const updatedName = editNames[targetUser.id]?.trim();
    const updatedPass = editPasswords[targetUser.id]?.trim();

    const res = await fetch("/api/admin/update-user", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session?.access_token}`,
      },
      body: JSON.stringify({
        targetUserId: targetUser.id,
        newFullName: updatedName,
        newPassword: updatedPass || undefined,
      }),
    });

    const result = await res.json();
    setSavingUserId(null);

    if (!res.ok) {
      setManageStatus({ type: "error", text: result.error || "Update failed." });
    } else {
      setManageStatus({
        type: "success",
        text: `Updated ${targetUser.user_id} (${updatedName}) successfully!`,
      });
      setEditPasswords((prev) => ({ ...prev, [targetUser.id]: "" }));
      if (profile && targetUser.id === profile.id && updatedName) {
        setProfile({ ...profile, full_name: updatedName });
      }
      setAllUsers((prev) =>
        prev.map((u) => (u.id === targetUser.id && updatedName ? { ...u, full_name: updatedName } : u))
      );
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-navy-900 font-semibold animate-pulse">
          Loading SCS &amp; BAE Workspace...
        </div>
      </div>
    );
  }

  if (!profile) return null;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="bg-navy-900 text-white shadow-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 p-2 rounded-lg">
              <Building2 className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-bold text-lg tracking-wide">SCS &amp; BAE</span>
              <span className="hidden sm:inline-block text-blue-300 text-xs ml-3 border-l border-blue-700 pl-3">
                Daily Work Management System
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="flex items-center gap-2 bg-navy-800 px-3 py-1.5 rounded-lg border border-blue-800/60">
              <UserCircle className="w-4 h-4 text-blue-300" />
              <span className="text-xs sm:text-sm font-medium">
                {profile.user_id}{" "}
                <span className="hidden md:inline text-blue-300">
                  ({profile.role === "owner" ? "Owner" : "Employee"})
                </span>
              </span>
            </div>

            {profile.role === "owner" && (
              <button
                onClick={openManageEmployees}
                className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-medium px-3 py-2 rounded-lg transition-colors"
                title="Add or edit employees"
              >
                <Users className="w-4 h-4" />
                <span className="hidden sm:inline">Manage Users</span>
              </button>
            )}

            <button
              onClick={() => {
                setPassStatus(null);
                setNewSelfPassword("");
                setConfirmSelfPassword("");
                setShowPassModal(true);
              }}
              className="flex items-center gap-1.5 bg-slate-700 hover:bg-slate-600 text-white text-xs sm:text-sm font-medium px-3 py-2 rounded-lg transition-colors"
              title="Change your password"
            >
              <KeyRound className="w-4 h-4" />
              <span className="hidden sm:inline">Password</span>
            </button>

            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-medium px-3.5 py-2 rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {profile.role === "owner" ? (
          <OwnerView profile={profile} />
        ) : (
          <EmployeeView profile={profile} />
        )}
      </main>

      {/* Change Own Password Modal */}
      {showPassModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">
                Change Password ({profile.user_id})
              </h3>
              <button
                onClick={() => setShowPassModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {passStatus && (
              <div
                className={`mb-4 p-3 rounded-lg text-sm font-medium ${
                  passStatus.type === "success"
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "bg-red-50 text-red-700 border border-red-200"
                }`}
              >
                {passStatus.text}
              </div>
            )}

            <form onSubmit={handleSelfPasswordUpdate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newSelfPassword}
                  onChange={(e) => setNewSelfPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-slate-900 focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmSelfPassword}
                  onChange={(e) => setConfirmSelfPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-slate-900 focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPassModal(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingPass}
                  className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg disabled:opacity-50"
                >
                  {savingPass ? "Saving..." : "Update Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Owner Manage Users Modal */}
      {showManageModal && profile.role === "owner" && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full p-6 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Manage Employees &amp; Login Accounts
                </h3>
                <p className="text-xs text-slate-500">
                  Create new employee logins or update existing employee names and passwords.
                </p>
              </div>
              <button
                onClick={() => setShowManageModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {manageStatus && (
              <div
                className={`mb-4 p-3 rounded-lg text-sm font-medium flex items-center gap-2 ${
                  manageStatus.type === "success"
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "bg-red-50 text-red-700 border border-red-200"
                }`}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{manageStatus.text}</span>
              </div>
            )}

            {/* Add New Employee Section */}
            <form
              onSubmit={handleCreateEmployee}
              className="mb-5 p-4 bg-blue-50/70 border border-blue-200 rounded-xl space-y-3"
            >
              <div className="flex items-center gap-1.5 text-sm font-bold text-navy-900">
                <UserPlus className="w-4 h-4 text-blue-600" />
                <span>Add New Employee</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  required
                  value={newEmpUserId}
                  onChange={(e) => setNewEmpUserId(e.target.value.toUpperCase())}
                  placeholder="Login User ID (e.g. EMP006)"
                  className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
                <input
                  type="text"
                  required
                  value={newEmpFullName}
                  onChange={(e) => setNewEmpFullName(e.target.value)}
                  placeholder="Employee Full Name"
                  className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newEmpPassword}
                  onChange={(e) => setNewEmpPassword(e.target.value)}
                  placeholder="Password (min 6 chars)"
                  className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={creatingEmp}
                  className="px-4 py-2 text-xs font-semibold text-white bg-navy-900 hover:bg-blue-800 rounded-lg disabled:opacity-50"
                >
                  {creatingEmp ? "Creating..." : "+ Create Employee Account"}
                </button>
              </div>
            </form>

            {/* Existing Employees List */}
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Existing Accounts ({allUsers.length})
            </div>

            <div className="overflow-y-auto space-y-2.5 pr-1">
              {allUsers.map((u) => (
                <div
                  key={u.id}
                  className="p-3.5 border border-slate-200 rounded-xl bg-slate-50 flex flex-col sm:flex-row sm:items-center gap-3"
                >
                  <div className="min-w-[110px]">
                    <span className="inline-block font-bold text-sm text-navy-900">
                      {u.user_id}
                    </span>
                    <span className="block text-[11px] uppercase tracking-wider text-slate-500">
                      {u.role}
                    </span>
                  </div>

                  <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={editNames[u.id] ?? u.full_name}
                      onChange={(e) =>
                        setEditNames((prev) => ({ ...prev, [u.id]: e.target.value }))
                      }
                      placeholder="Full Name"
                      className="px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:ring-2 focus:ring-blue-600 focus:outline-none"
                    />
                    <input
                      type="password"
                      value={editPasswords[u.id] ?? ""}
                      onChange={(e) =>
                        setEditPasswords((prev) => ({ ...prev, [u.id]: e.target.value }))
                      }
                      placeholder="New Password (optional)"
                      className="px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:ring-2 focus:ring-blue-600 focus:outline-none"
                    />
                  </div>

                  <button
                    onClick={() => handleAdminSaveUser(u)}
                    disabled={savingUserId === u.id}
                    className="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg disabled:opacity-50 shrink-0"
                  >
                    {savingUserId === u.id ? "Saving..." : "Save"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
