"use client";

import React from "react";
import ShopModal from "./shop/shop-modal";
import BagModal from "./bag/bag-modal";

export type ViewMode = "shop" | "inventory";

export interface InventoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  coins?: number;
  onCoinsChange?: (newCoins: number) => void;
  ownedPokemonIds?: (string | number)[];
  onPokemonBought?: (pokemon: any) => void;
  onPotionBought?: (potion: any) => void;
  onGemStoneBought?: (stone: any) => void;
  initialMode?: ViewMode;
}

/**
 * Backwards-compatible wrapper delegating to modularized ShopModal or BagModal.
 */
export default function InventoryModal({
  isOpen,
  onClose,
  coins = 100,
  onCoinsChange,
  ownedPokemonIds = [],
  onPokemonBought,
  onPotionBought,
  onGemStoneBought,
  initialMode = "shop",
}: InventoryModalProps) {
  if (!isOpen) return null;

  if (initialMode === "inventory") {
    return (
      <BagModal
        isOpen={isOpen}
        onClose={onClose}
        coins={coins}
        onCoinsChange={onCoinsChange}
        onInventoryChanged={() => onPokemonBought?.(null)}
      />
    );
  }

  return (
    <ShopModal
      isOpen={isOpen}
      onClose={onClose}
      coins={coins}
      onCoinsChange={onCoinsChange}
      ownedPokemonIds={ownedPokemonIds}
      onPokemonBought={onPokemonBought}
      onPotionBought={onPotionBought}
      onGemStoneBought={onGemStoneBought}
    />
  );
}

export { ShopModal, BagModal };
