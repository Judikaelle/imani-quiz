import { NextResponse } from "next/server";
import { getSessionUsername } from "@/lib/auth/session";
import { getDuelState } from "@/lib/duel/queries";

/** Polled by the duel room's client component every 1s — see lib/duel/queries.ts's getDuelState docstring for how it also referees question advancement. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const username = await getSessionUsername();
  if (!username) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { id } = await params;
  const state = await getDuelState(id, username);
  if (!state) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (state.hostUsername !== username && state.guestUsername !== username) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  return NextResponse.json(state);
}
