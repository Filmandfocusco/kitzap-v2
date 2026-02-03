import { NextResponse } from "next/server";

import { getSupabaseAdmin } from "../../../../lib/supabase/server";

const BUCKET_NAME = "kitzap-photos";
const SIGNED_URL_TTL_SECONDS = 60 * 5;

export const POST = async (request: Request) => {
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

  const body = await request.json().catch(() => null);
  const showId = body?.showId;
  const paths = body?.paths;

  if (typeof showId !== "string" || !Array.isArray(paths)) {
    return NextResponse.json(
      { error: "Invalid payload." },
      { status: 400 },
    );
  }

  const photoPaths = paths.filter(
    (path: unknown): path is string =>
      typeof path === "string" && path.trim().length > 0,
  );

  if (photoPaths.length === 0) {
    return NextResponse.json(
      { error: "No photo paths provided." },
      { status: 400 },
    );
  }

  const supabaseAdmin = getSupabaseAdmin();
  const { data: userData, error: userError } =
    await supabaseAdmin.auth.getUser(token);

  if (userError || !userData?.user) {
    return NextResponse.json(
      { error: "Invalid authorization token." },
      { status: 401 },
    );
  }

  const { data: membership, error: membershipError } = await supabaseAdmin
    .from("show_members")
    .select("id")
    .eq("show_id", showId)
    .eq("user_id", userData.user.id)
    .limit(1)
    .maybeSingle();

  if (membershipError) {
    return NextResponse.json(
      { error: "Unable to verify show membership." },
      { status: 500 },
    );
  }

  if (!membership) {
    return NextResponse.json(
      { error: "User is not a member of this show." },
      { status: 403 },
    );
  }

  const { data, error } = await supabaseAdmin.storage
    .from(BUCKET_NAME)
    .createSignedUrls(photoPaths, SIGNED_URL_TTL_SECONDS);

  if (error) {
    return NextResponse.json(
      { error: "Unable to sign photo URLs." },
      { status: 500 },
    );
  }

  return NextResponse.json({ signedUrls: data });
};
