// USER

id
Email 
GameTag
Coins = 100
score
onboarding

// Pokemon DB

id
Name
Evol 1,2,3
Attack
Def.
Sp. Attack
Sp. Def
HP
speed
type1
type2
//backend map to store strong and weak against
attack supported -> map[attack id] // ordered by availbilty per level

//type

id
name

//type effectiveness 

attackId 
defenseId
multiplier

// Attacks

id
name
dmg
type_attack
str_against
weak_against

// User Pokemon

user_id
pokemon_id
xp
level
is_active: bool

type gamesession struct{
	user 1
	user 2
	poke_stats{
		id,
		rem_hel
	}
	coin_bet
}


//store

item_id
item_type : enum(poke,food,health,evol_stone)
price

//game logs

played_against
win:bool


// tasks ???? 
// logic for boss battles
// elogic for scoring
// coins stream 
// redis queue
// sockts for game state


