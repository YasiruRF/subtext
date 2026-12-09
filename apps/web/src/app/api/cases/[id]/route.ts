import { NextResponse } from "next/server";
import { getCaseFile, recordPeerVerdict, type PeerVoteType } from "@subtext/db";

export async function GET(
  _req: Request,
  context: { params: { id: string } }
) {
  const record = await getCaseFile(context.params.id);
  if (!record) {
    return NextResponse.json(
      { error: "Classified Case File not found or expired." },
      { status: 404 }
    );
  }
  return NextResponse.json(record);
}

export async function POST(
  req: Request,
  context: { params: { id: string } }
) {
  const body = (await req.json()) as { vote?: PeerVoteType };
  if (
    body.vote !== "accurate" &&
    body.vote !== "partial" &&
    body.vote !== "wrong"
  ) {
    return NextResponse.json({ error: "Invalid peer vote." }, { status: 400 });
  }

  const updated = await recordPeerVerdict(context.params.id, body.vote);
  if (!updated) {
    return NextResponse.json({ error: "Case file not found." }, { status: 404 });
  }
  return NextResponse.json(updated);
}
