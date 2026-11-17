import { NextRequest, NextResponse } from "next/server";
import { getBattleState } from "@/lib/redis";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const roomId = searchParams.get("roomId");

    if (!roomId) {
      return NextResponse.json(
        { error: "Missing roomId query parameter" },
        { status: 400 }
      );
    }

    const battleState = await getBattleState(roomId);
    if (!battleState) {
      return NextResponse.json(
        { error: "Match not found or expired" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: battleState,
    });
  } catch (error: any) {
    console.error("[API Match Error]:", error);
    return NextResponse.json(
      { error: "Failed to fetch match details" },
      { status: 500 }
    );
  }
}
