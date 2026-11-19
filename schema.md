## Table `users`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `game_tag` | `text` |  Nullable Unique |
| `coins` | `int4` |  |
| `score` | `int4` |  |
| `onboarding` | `bool` |  Nullable |
| `created_at` | `timestamp` |  |
| `updated_at` | `timestamp` |  |

## Table `pokemon_types`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `int2` | Primary Identity |
| `name` | `text` |  Unique |

## Table `type_effectiveness`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `attacking_type_id` | `int2` | Primary |
| `defending_type_id` | `int2` | Primary |
| `multiplier` | `numeric` |  |

## Table `pokemon`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `name` | `text` |  Unique |
| `hp` | `int4` |  |
| `attack` | `int4` |  |
| `defense` | `int4` |  |
| `special_attack` | `int4` |  |
| `special_defense` | `int4` |  |
| `speed` | `int4` |  |
| `type1_id` | `int2` |  |
| `type2_id` | `int2` |  Nullable |
| `created_at` | `timestamptz` |  |
| `isstarter` | `bool` |  |
| `sprite_url` | `int4` |  |

## Table `attacks`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `name` | `text` |  Unique |
| `type_id` | `int2` |  |
| `damage` | `int4` |  |
| `category` | `text` |  |
| `accuracy` | `int4` |  |
| `pp` | `int4` |  |
| `effect` | `text` |  Nullable |
| `description` | `text` |  Nullable |
| `created_at` | `timestamptz` |  |

## Table `pokemon_attacks`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `pokemon_id` | `uuid` | Primary |
| `attack_id` | `uuid` | Primary |
| `unlock_level` | `int4` |  |
| `learn_method` | `text` |  |

## Table `user_pokemon`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `user_id` | `uuid` |  |
| `pokemon_id` | `uuid` |  |
| `nickname` | `text` |  Nullable |
| `level` | `int4` |  |
| `xp` | `int4` |  |
| `is_active` | `bool` |  |
| `acquired_at` | `timestamptz` |  |
| `current_hp` | `int4` |  Nullable |
| `bonus_attack` | `int4` |  Nullable |
| `bonus_defense` | `int4` |  Nullable |
| `bonus_speed` | `int4` |  Nullable |

## Table `user_pokemon_moves`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `user_pokemon_id` | `uuid` | Primary |
| `attack_id` | `uuid` | Primary |
| `current_pp` | `int4` |  |
| `slot` | `int2` |  |

## Table `pokemon_evolutions`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `from_pokemon_id` | `uuid` |  |
| `to_pokemon_id` | `uuid` |  |
| `created_at` | `timestamptz` |  |

## Table `evolution_conditions`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `evolution_id` | `uuid` |  |
| `condition_type` | `text` |  |
| `condition_value` | `text` |  Nullable |
| `condition_group` | `int2` |  |
| `created_at` | `timestamptz` |  |
| `required_item_id` | `uuid` |  Nullable |

## Table `user_items`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `user_id` | `uuid` |  |
| `item_id` | `uuid` |  |
| `quantity` | `int4` |  |
| `acquired_at` | `timestamptz` |  Nullable |

## Table `items`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `name` | `text` |  Unique |
| `description` | `text` |  Nullable |
| `category` | `text` |  |
| `effect` | `jsonb` |  |
| `attack_id` | `uuid` |  Nullable |
| `evolution_item` | `text` |  Nullable |
| `created_at` | `timestamptz` |  |
| `sprite_url` | `text` |  Nullable |

## Table `shop_items`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `item_id` | `uuid` |  Unique |
| `price` | `int4` |  |
| `is_available` | `bool` |  |
| `created_at` | `timestamptz` |  |

## Table `shop_pokemon`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `pokemon_id` | `uuid` |  Unique |
| `price` | `int4` |  |
| `is_available` | `bool` |  |
| `created_at` | `timestamptz` |  |
| `rarity` | `text` |  |

## RLS Policies

### `pokemon`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `Allow all users to read pokemon` | SELECT | public | PERMISSIVE | `true` | — |

### `pokemon_types`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `Allow all users to read pokemon_types` | SELECT | public | PERMISSIVE | `true` | — |

### `users`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `Users can insert own profile` | INSERT | public | PERMISSIVE | — | `(auth.uid() = id)` |
| `Users can update own profile` | UPDATE | public | PERMISSIVE | `(auth.uid() = id)` | `(auth.uid() = id)` |
| `Users can view all profiles` | SELECT | public | PERMISSIVE | `true` | — |
| `Users can view own profile` | SELECT | authenticated | PERMISSIVE | `(auth.uid() = id)` | — |

### `user_pokemon`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `Users can manage own pokemon` | ALL | public | PERMISSIVE | `(auth.uid() = user_id)` | `(auth.uid() = user_id)` |
| `Users can view their own pokemon` | SELECT | authenticated | PERMISSIVE | `(auth.uid() = user_id)` | — |

### `user_pokemon_moves`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `Users can manage own pokemon moves` | ALL | public | PERMISSIVE | `(EXISTS ( SELECT 1    FROM user_pokemon up   WHERE ((up.id = user_pokemon_moves.user_pokemon_id) AND (up.user_id = auth.uid()))))` | `(EXISTS ( SELECT 1    FROM user_pokemon up   WHERE ((up.id = user_pokemon_moves.user_pokemon_id) AND (up.user_id = auth.uid()))))` |
| `Users can view their pokemon moves` | SELECT | authenticated | PERMISSIVE | `(EXISTS ( SELECT 1    FROM user_pokemon up   WHERE ((up.id = user_pokemon_moves.user_pokemon_id) AND (up.user_id = auth.uid()))))` | — |

### `user_items`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `Users can manage own items` | ALL | public | PERMISSIVE | `(auth.uid() = user_id)` | `(auth.uid() = user_id)` |
| `Users can view their own inventory items` | SELECT | authenticated | PERMISSIVE | `(auth.uid() = user_id)` | — |





