"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import EmployeeView from "./EmployeeView";
import OwnerView from "./OwnerView";
import { Building2, LogOut, UserCircle } from "lucide-react";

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

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 bg-navy-800 px-3 py-1.5 rounded-lg border border-blue-800/60">
              <UserCircle className="w-4 h-4 text-blue-300" />
              <span className="text-xs sm:text-sm font-medium">
                {profile.user_id}{" "}
                <span className="hidden md:inline text-blue-300">
                  ({profile.role === "owner" ? "Owner" : "Employee"})
                </span>
              </span>
            </div>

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
    </div>
  );
}
