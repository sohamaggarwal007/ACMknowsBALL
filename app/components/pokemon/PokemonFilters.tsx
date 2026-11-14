
"use client";

interface PokemonFiltersProps {
  search: string;
  setSearch: (value: string) => void;
  selectedType: string;
  setSelectedType: (value: string) => void;
  selectedRarity: string;
  setSelectedRarity: (value: string) => void;
  sortBy: string;
  setSortBy: (value: string) => void;
}

export default function PokemonFilters({
  search,
  setSearch,
  selectedType,
  setSelectedType,
  selectedRarity,
  setSelectedRarity,
  sortBy,
  setSortBy,
}: PokemonFiltersProps) {
  return (
    <div className="mb-6 grid grid-cols-1 gap-3 md:grid-cols-4">
      <input
        type="text"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search Pokémon..."
        className="rounded-lg border border-white/10 bg-[#171923] px-4 py-3 text-white outline-none focus:border-purple-500"
      />

      <select
        value={selectedType}
        onChange={(e) => setSelectedType(e.target.value)}
        className="rounded-lg border border-white/10 bg-[#171923] px-4 py-3 text-white"
      >
        <option value="All">All Types</option>
        {[
          "Normal", "Fire", "Water", "Electric", "Grass",
          "Ice", "Fighting", "Poison", "Ground", "Flying",
          "Psychic", "Bug", "Rock", "Ghost", "Dragon",
          "Dark", "Steel", "Fairy",
        ].map((type) => (
          <option key={type} value={type}>
            {type}
          </option>
        ))}
      </select>

      <select
        value={selectedRarity}
        onChange={(e) => setSelectedRarity(e.target.value)}
        className="rounded-lg border border-white/10 bg-[#171923] px-4 py-3 text-white"
      >
        <option value="All">All Rarities</option>
        {["Common", "Uncommon", "Rare", "Epic", "Legendary"].map(
          (rarity) => (
            <option key={rarity} value={rarity}>
              {rarity}
            </option>
          )
        )}
      </select>

      <select
        value={sortBy}
        onChange={(e) => setSortBy(e.target.value)}
        className="rounded-lg border border-white/10 bg-[#171923] px-4 py-3 text-white"
      >
        <option value="name">Name: A–Z</option>
        <option value="price-low">Price: Low to High</option>
        <option value="price-high">Price: High to Low</option>
        <option value="strength">Strength: High to Low</option>
      </select>
    </div>
  );
}
