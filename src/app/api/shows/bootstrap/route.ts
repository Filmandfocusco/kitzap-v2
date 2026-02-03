import { NextResponse } from "next/server";

import { getSupabaseAdmin } from "../../../../lib/supabase/server";

export async function POST(request: Request) {
  const authHeader = request.headers.get("authorization");
  const token = authHeader?.startsWith("Bearer ")
    ? authHeader.slice("Bearer ".length)
    : null;

  if (!token) {
    return NextResponse.json(
      { error: "Missing authorization token." },
      { status: 401 },
    );
  }

  const supabaseAdmin = getSupabaseAdmin();
  const { data: userData, error: userError } =
    await supabaseAdmin.auth.getUser(token);

  if (userError || !userData.user) {
    return NextResponse.json(
      { error: "Invalid authorization token." },
      { status: 401 },
    );
  }

  const userId = userData.user.id;
  const { data: membership, error: membershipError } = await supabaseAdmin
    .from("show_members")
    .select("show_id")
    .eq("user_id", userId)
    .limit(1);

  if (membershipError) {
    return NextResponse.json(
      { error: "Unable to read show membership." },
      { status: 500 },
    );
  }

  let showId = membership?.[0]?.show_id as string | undefined;

  if (!showId) {
    const { data: showData, error: showError } = await supabaseAdmin
      .from("shows")
      .insert({ name: "My First Show" })
      .select("id")
      .single();

    if (showError || !showData?.id) {
      return NextResponse.json(
        { error: "Unable to create show." },
        { status: 500 },
      );
    }

    showId = showData.id;

    const { error: memberError } = await supabaseAdmin
      .from("show_members")
      .insert({
        user_id: userId,
        show_id: showId,
        role: "owner",
      });

    if (memberError) {
      return NextResponse.json(
        { error: "Unable to create show membership." },
        { status: 500 },
      );
    }
  }

  return NextResponse.json({ showId });
}
