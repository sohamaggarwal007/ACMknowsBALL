/**
 * Checks if an attack hits its target based on move accuracy.
 * Rule: Math.random() * 100 < accuracy
 */
export function checkAccuracy(accuracy) {
  if (accuracy == null || accuracy >= 100) {
    return true;
  }
  if (accuracy <= 0) {
    return false;
  }
  const roll = Math.random() * 100;
  return roll < accuracy;
}
