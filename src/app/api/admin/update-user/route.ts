import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const token = authHeader.replace("Bearer ", "");
    const supabaseUserClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    const { data: { user }, error: authError } = await supabaseUserClient.auth.getUser(token);
    if (authError || !user) {
      return NextResponse.json({ error: "Invalid session" }, { status: 401 });
    }

    const supabaseAdmin = getSupabaseAdmin();

    // Check caller's role
    const { data: callerProfile } = await supabaseAdmin
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    const body = await req.json();
    const { targetUserId, newFullName, newPassword } = body;

    const isOwner = callerProfile?.role === "owner";
    const isSelf = user.id === targetUserId;

    if (!isOwner && !isSelf) {
      return NextResponse.json({ error: "Permission denied" }, { status: 403 });
    }

    // 1. Update display name in profiles (Owner or Self)
    if (newFullName && newFullName.trim()) {
      const { error: profileError } = await supabaseAdmin
        .from("profiles")
        .update({ full_name: newFullName.trim() })
        .eq("id", targetUserId);

      if (profileError) {
        return NextResponse.json({ error: profileError.message }, { status: 400 });
      }
    }

    // 2. Update password in Supabase Auth (Owner or Self)
    if (newPassword && newPassword.trim()) {
      if (newPassword.trim().length < 6) {
        return NextResponse.json(
          { error: "Password must be at least 6 characters." },
          { status: 400 }
        );
      }

      const { error: passError } = await supabaseAdmin.auth.admin.updateUserById(
        targetUserId,
        { password: newPassword.trim() }
      );

      if (passError) {
        return NextResponse.json({ error: passError.message }, { status: 400 });
      }
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Server error" }, { status: 500 });
  }
}
