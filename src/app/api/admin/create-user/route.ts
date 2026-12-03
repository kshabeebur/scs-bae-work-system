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

    // Verify caller is owner
    const { data: callerProfile } = await supabaseAdmin
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (callerProfile?.role !== "owner") {
      return NextResponse.json({ error: "Only the owner can create employees." }, { status: 403 });
    }

    const body = await req.json();
    const cleanUserId = (body.userId || "").trim().toUpperCase();
    const cleanFullName = (body.fullName || "").trim();
    const cleanPassword = (body.password || "").trim();

    if (!cleanUserId || !cleanFullName || !cleanPassword) {
      return NextResponse.json({ error: "User ID, Full Name, and Password are required." }, { status: 400 });
    }

    if (!/^[A-Z0-9_]+$/.test(cleanUserId)) {
      return NextResponse.json(
        { error: "User ID can only contain letters, numbers, and underscores (no spaces)." },
        { status: 400 }
      );
    }

    if (cleanPassword.length < 6) {
      return NextResponse.json({ error: "Password must be at least 6 characters." }, { status: 400 });
    }

    // Check if User ID already exists
    const { data: existing } = await supabaseAdmin
      .from("profiles")
      .select("id")
      .eq("user_id", cleanUserId)
      .maybeSingle();

    if (existing) {
      return NextResponse.json({ error: `User ID "${cleanUserId}" already exists.` }, { status: 400 });
    }

    // Create user in Supabase Auth
    const internalEmail = `${cleanUserId.toLowerCase()}@scsandbae.local`;
    const { data: createdAuth, error: createAuthError } = await supabaseAdmin.auth.admin.createUser({
      email: internalEmail,
      password: cleanPassword,
      email_confirm: true,
      user_metadata: { user_id: cleanUserId, full_name: cleanFullName },
    });

    if (createAuthError || !createdAuth.user) {
      return NextResponse.json(
        { error: createAuthError?.message || "Failed to create login account." },
        { status: 400 }
      );
    }

    // Insert row into profiles table
    const { data: newProfile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .insert({
        id: createdAuth.user.id,
        user_id: cleanUserId,
        full_name: cleanFullName,
        role: "employee",
      })
      .select()
      .single();

    if (profileError) {
      // Rollback auth user if profile insert fails
      await supabaseAdmin.auth.admin.deleteUser(createdAuth.user.id);
      return NextResponse.json({ error: profileError.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, profile: newProfile });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Server error" }, { status: 500 });
  }
}
