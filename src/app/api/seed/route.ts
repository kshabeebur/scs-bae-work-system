export const dynamic = 'force-dynamic';
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { userIdToEmail } from "@/lib/supabaseClient";

const INITIAL_ACCOUNTS = [
  { userId: "ADMIN001", password: "owner123", fullName: "Owner (SCS & BAE)", role: "owner" },
  { userId: "EMP001", password: "emp123", fullName: "Employee 1 (EMP001)", role: "employee" },
  { userId: "EMP002", password: "emp123", fullName: "Employee 2 (EMP002)", role: "employee" },
  { userId: "EMP003", password: "emp123", fullName: "Employee 3 (EMP003)", role: "employee" },
  { userId: "EMP004", password: "emp123", fullName: "Employee 4 (EMP004)", role: "employee" },
  { userId: "EMP005", password: "emp123", fullName: "Employee 5 (EMP005)", role: "employee" },
];

export async function GET() {
  try {
    const supabaseAdmin = getSupabaseAdmin();
    const results = [];

    for (const acc of INITIAL_ACCOUNTS) {
      const email = userIdToEmail(acc.userId);
      const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
        email,
        password: acc.password,
        email_confirm: true,
      });

      if (authError) {
        results.push({ userId: acc.userId, status: "Already exists or skipped", detail: authError.message });
        continue;
      }

      if (authData.user) {
        const { error: profileError } = await supabaseAdmin.from("profiles").upsert({
          id: authData.user.id,
          user_id: acc.userId,
          full_name: acc.fullName,
          role: acc.role,
        });

        if (profileError) {
          results.push({ userId: acc.userId, status: "Profile error", detail: profileError.message });
        } else {
          results.push({ userId: acc.userId, status: "Created successfully" });
        }
      }
    }

    return NextResponse.json({
      company: "SCS & BAE",
      message: "Account initialization complete.",
      results,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to initialize accounts" }, { status: 500 });
  }
}
