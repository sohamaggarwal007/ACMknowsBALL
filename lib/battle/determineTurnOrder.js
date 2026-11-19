/**
 * Determines which participant attacks first according to Section 1 of pokemon_pvp_attack_logic.md:
 * 1. Move priority: higher priority goes first.
 * 2. Speed tie: higher Pokemon speed goes first.
 * 3. Random roll (50/50): if priority and speed are both equal.
 */
export function determineTurnOrder(participant1, participant2) {
  // 1. Move Priority Check
  if (participant1.priority > participant2.priority) {
    return [participant1, participant2];
  }
  if (participant2.priority > participant1.priority) {
    return [participant2, participant1];
  }

  // 2. Speed Stat Check
  if (participant1.speed > participant2.speed) {
    return [participant1, participant2];
  }
  if (participant2.speed > participant1.speed) {
    return [participant2, participant1];
  }

  // 3. Random 50/50 Tie-breaker
  return Math.random() < 0.5
    ? [participant1, participant2]
    : [participant2, participant1];
}
