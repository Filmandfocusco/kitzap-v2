import { NextResponse } from "next/server";

import { getSupabaseAdmin } from "../../../../lib/supabase/server";

const BUCKET_NAME = "kitzap-photos";
const VALID_ENTITY_TYPES = new Set(["items", "kits"]);

type EntityType = "items" | "kits";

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

  const formData = await request.formData().catch(() => null);

  if (!formData) {
    return NextResponse.json({ error: "Invalid form data." }, { status: 400 });
  }

  const file = formData.get("file");
  const showId = formData.get("showId");
  const entityType = formData.get("entityType");
  const entityId = formData.get("entityId");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Missing file." }, { status: 400 });
  }

  if (
    typeof showId !== "string" ||
    typeof entityType !== "string" ||
    typeof entityId !== "string" ||
    !VALID_ENTITY_TYPES.has(entityType)
  ) {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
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

  const path = `shows/${showId}/${entityType}/${entityId}/main.jpg`;
  const { error: uploadError } = await supabaseAdmin.storage
    .from(BUCKET_NAME)
    .upload(path, file, {
      cacheControl: "3600",
      upsert: true,
    });

  if (uploadError) {
    return NextResponse.json(
      { error: "Unable to upload photo." },
      { status: 500 },
    );
  }

  const tableName: EntityType = entityType as EntityType;
  const { data: updatedRow, error: updateError } = await supabaseAdmin
    .from(tableName)
    .update({ photo_path: path })
    .eq("id", entityId)
    .eq("show_id", showId)
    .select("id")
    .maybeSingle();

  if (updateError) {
    return NextResponse.json(
      { error: "Unable to update photo path." },
      { status: 500 },
    );
  }

  if (!updatedRow) {
    return NextResponse.json({ error: "Record not found." }, { status: 404 });
  }

  return NextResponse.json({ path });
};
