import { NextResponse } from "next/server";
import { approveCommentByPublicId, deleteCommentByPublicId } from "@/lib/blog-engagement/comments";
import { parsePostSlug, parsePublicCommentId } from "@/lib/blog-engagement/schema";
import { requireAdminAction } from "@/lib/requireAdmin";
import { verifyAdminCsrf } from "@/lib/security/csrf";
import { assertMutationOriginFromHeaders } from "@/lib/security/origin";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ error: "Method not allowed" }, { status: 405 });
}

export async function POST(request: Request) {
  const origin = assertMutationOriginFromHeaders(request.headers);
  if (!origin.ok) {
    return NextResponse.json({ error: "Forbidden." }, { status: origin.status });
  }

  const session = await requireAdminAction();
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const action = body.action === "delete" ? "delete" : body.action === "approve" ? "approve" : null;
  if (!action) return NextResponse.json({ error: "Invalid action." }, { status: 400 });

  const csrf = typeof body.csrf === "string" ? body.csrf : "";
  if (!verifyAdminCsrf(session.user?.email ?? "", csrf)) {
    return NextResponse.json({ error: "Invalid CSRF token." }, { status: 403 });
  }

  const idParsed = parsePublicCommentId(String(body.publicId ?? ""));
  const slugParsed = parsePostSlug(String(body.postSlug ?? ""));
  if (!idParsed.ok || !slugParsed.ok) {
    return NextResponse.json({ error: "Invalid comment." }, { status: 400 });
  }

  const record =
    action === "approve"
      ? await approveCommentByPublicId(idParsed.value)
      : await deleteCommentByPublicId(idParsed.value);

  if (!record || record.postSlug !== slugParsed.value) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}