import { apiHandler, requireAuth } from "@/lib/api";
import { getUserActiveBattle, getBattleState, clearUserActiveBattle } from "@/lib/redis";

export const GET = apiHandler(async () => {
  const { user } = await requireAuth();

  const roomId = await getUserActiveBattle(user.id);
  if (!roomId) {
    return { active: false };
  }

  const battleState = await getBattleState(roomId);
  if (!battleState || battleState.status !== "ACTIVE") {
    // Battle is already concluded or missing - clear stale mapping
    await clearUserActiveBattle(user.id);
    return { active: false };
  }

  const p1 = battleState.user1 || battleState.player1;
  const p2 = battleState.user2 || battleState.player2;
  const isU1 = (p1?.userId || p1?.id) === user.id;
  const opp = isU1 ? p2 : p1;

  return {
    active: true,
    roomId,
    betAmount: battleState.betAmount || battleState.coin_bet || 200,
    opponentName: opp?.gameTag || "OPPONENT",
    round: battleState.round || 1,
    disconnectedPlayerId: battleState.disconnectedPlayerId || null,
    disconnectDeadline: battleState.disconnectDeadline || null,
  };
});
