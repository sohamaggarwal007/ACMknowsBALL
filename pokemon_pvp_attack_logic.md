# Pokémon PvP Attack Logic

## 1. Battle turn flow

1.  Receive both players' selected attacks.
2.  Validate that each Pokémon knows the selected attack and has enough
    PP.
3.  Determine action order using attack priority first, then Pokémon
    Speed.
4.  Resolve the first attack: check accuracy, calculate damage or apply
    its effect, and consume 1 PP.
5.  Check whether the target has fainted.
6.  If the second Pokémon can still act, resolve its attack.
7.  Persist HP, PP, status, and turn state atomically.

A missed attack still consumes PP. A Pokémon that faints before its
action does not execute that action.

## 2. Attack priority

Add a `priority` column to `public.attacks`:

``` sql
ALTER TABLE public.attacks
ADD COLUMN IF NOT EXISTS priority smallint NOT NULL DEFAULT 0;
```

Higher values act first. Most attacks should have priority `0`.

Example values:

  Attack               Priority
  ------------------ ----------
  Quick Attack                1
  Mach Punch                  1
  Aqua Jet                    1
  Bullet Punch                1
  Extreme Speed               2
  Protect                     4
  Ordinary attacks            0
  Roar                       -6
  Whirlwind                  -6

These are example values for the simplified game. Set the priority for
each move you support.

### Action-order rules

1.  Compare the selected attacks' `priority`.
2.  Higher priority acts first, regardless of Speed.
3.  If priority is equal, higher Pokémon `speed` acts first.
4.  If both priority and Speed are equal, randomly choose which Pokémon
    acts first.

For example, Quick Attack (priority 1) acts before an ordinary attack
(priority 0), even if the ordinary attack user is faster.

## 3. Damage calculation

Use `attacks.damage` as the move's base power. There is **no random
damage modifier**.

For damaging attacks:

`BaseDamage = floor((((2 * Level / 5) + 2) * Power * (AttackStat / DefenseStat)) / 50) + 2`

Where:

-   `Level`: attacking Pokémon's level.
-   `Power`: attack's base power (`attacks.damage`).
-   `AttackStat`: relevant attacking stat.
-   `DefenseStat`: relevant defending stat.

Choose stats based on attack category:

  Category     Attacking stat          Defending stat
  ------------ ----------------------- -----------------------
  `physical`   `attack`                `defense`
  `special`    `special_attack`        `special_defense`
  `status`     No damage calculation   No damage calculation

Guard against a defending stat of zero (for example, use 1 as the
minimum divisor). Status moves use their effect logic instead of this
formula.

## 4. Damage modifiers

### Same Type Attack Bonus (STAB)

If the attack type matches either attacking Pokémon type, `STAB = 1.5`.
Otherwise, `STAB = 1`.

### Type effectiveness

Look up the attack type against each defender type in
`type_effectiveness`, then multiply the results.

  Effectiveness          Multiplier
  -------------------- ------------
  Super effective                 2
  Not very effective            0.5
  Neutral                         1
  Immune                          0

For dual-type Pokémon, multiply both type multipliers. For example, 2x
against each defending type results in 4x overall effectiveness.

### Final damage

`FinalDamage = floor(BaseDamage * STAB * Effectiveness)`

There is no random damage modifier. Given the same battle state and
actions, damage is deterministic unless another explicitly random
mechanic (such as a critical hit) is enabled.

If the attack hits and effectiveness is greater than zero, enforce at
least 1 damage:

``` ts
const finalDamage =
  effectiveness === 0
    ? 0
    : Math.max(1, Math.floor(baseDamage * stab * effectiveness));
```

## 5. Accuracy

``` ts
function checkAccuracy(accuracy: number): boolean {
  return Math.random() * 100 < accuracy;
}
```

-   Accuracy 100 always hits.
-   A miss consumes 1 PP.
-   A miss does not deal damage or apply the move's effect.

This assumes accuracy/evasion stat stages are not implemented yet.

## 6. Critical hits (optional)

Critical hits are separate from the removed random damage modifier. If
you want fully deterministic damage in the initial version, disable
critical hits too.

Optional example:

``` ts
const isCritical = Math.random() < 0.0625;

if (isCritical) {
  finalDamage = Math.floor(finalDamage * 1.5);
}
```

## 7. Status and stat-changing attacks

Status moves do not use the damage formula unless you explicitly define
them as damaging moves with an additional effect.

Store structured effects in `attacks.effect` (JSONB), for example:

``` json
{
  "type": "stat_change",
  "stat": "attack",
  "stages": 2,
  "target": "self"
}
```

``` json
{
  "type": "status",
  "status": "poison",
  "target": "opponent"
}
```

Examples:

  Attack         Example effect
  -------------- -------------------------------------------------
  Swords Dance   Raise user's Attack
  Calm Mind      Raise user's Special Attack and Special Defense
  Protect        Prevent incoming damage for the turn
  Toxic          Inflict poison
  Sleep Powder   Attempt to inflict sleep

Define and validate supported effect formats on the server. Do not
execute arbitrary instructions from JSON.

## 8. Suggested TypeScript structure

``` text
lib/
  battle/
    validateMove.ts
    determineTurnOrder.ts
    calculateDamage.ts
    calculateEffectiveness.ts
    checkAccuracy.ts
    applyEffect.ts
    resolveTurn.ts
```

  -----------------------------------------------------------------------
  Function                            Responsibility
  ----------------------------------- -----------------------------------
  `validateMove()`                    Check move ownership and remaining
                                      PP

  `determineTurnOrder()`              Compare priority, then Speed, then
                                      resolve ties

  `calculateDamage()`                 Calculate base damage, STAB, and
                                      effectiveness

  `calculateEffectiveness()`          Read type multipliers

  `checkAccuracy()`                   Determine whether the attack hits

  `applyEffect()`                     Apply supported status/stat effects

  `resolveTurn()`                     Resolve both actions and update
                                      battle state
  -----------------------------------------------------------------------

## 9. Example action-order function

``` ts
type BattleAction = {
  priority: number;
  speed: number;
  playerId: string;
};

function determineTurnOrder(
  first: BattleAction,
  second: BattleAction
): BattleAction[] {
  if (first.priority !== second.priority) {
    return first.priority > second.priority
      ? [first, second]
      : [second, first];
  }

  if (first.speed !== second.speed) {
    return first.speed > second.speed
      ? [first, second]
      : [second, first];
  }

  // Speed tie: randomly choose the first actor.
  return Math.random() < 0.5
    ? [first, second]
    : [second, first];
}
```

When resolving the ordered actions, skip an action if that Pokémon has
fainted or otherwise cannot act by the time its action is reached.

## 10. Server-side and database safety

-   Keep battle calculations on the server. Never trust client-submitted
    damage, HP, PP, priority, Speed, or type effectiveness.
-   Load move and Pokémon stats from trusted database records.
-   Validate that the selected move belongs to that Pokémon and has PP
    remaining.
-   Consume PP and update HP/status in the same atomic turn resolution.
-   Protect turn resolution against duplicate or simultaneous requests
    (for example, with a transaction and a turn/version check).
-   Do not let the client directly update authoritative battle HP, PP,
    coins, or other game state.

## 11. Recommended implementation order

1.  Move validation and PP consumption.
2.  Priority-based action order, then Speed.
3.  Physical and special damage.
4.  STAB and type effectiveness.
5.  Accuracy.
6.  Fainting and action skipping.
7.  Status moves and stat changes.
8.  Optional critical hits and other advanced mechanics.
