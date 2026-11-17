"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import InventoryModal from "@/components/inventory/InventoryModal";

export default function InventoryPage() {
  const router = useRouter();
  const [coins, setCoins] = useState<number>(100);

  useEffect(() => {
    async function fetchUserCoins() {
      try {
        const res = await fetch("/api/user/me");
        if (res.ok) {
          const json = await res.json();
          const player = json.data?.player ?? json.player;
          if (player && typeof player.coins === "number") {
            setCoins(player.coins);
          }
        }
      } catch (err) {
        console.error("Failed to fetch user coins:", err);
      }
    }

    fetchUserCoins();
  }, []);

  const handleClose = () => {
    if (window.history.length > 1) {
      router.back();
    } else {
      router.push("/dashboard");
    }
  };

  return (
    <main className="relative min-h-screen w-full overflow-hidden select-none bg-[url('/landing_page_background.png')] bg-cover bg-center bg-no-repeat [image-rendering:pixelated] flex items-center justify-center p-3 sm:p-6">
      {/* Standalone Inventory / Poké Market Screen */}
      <InventoryModal
        isOpen={true}
        onClose={handleClose}
        coins={coins}
        onCoinsChange={(newCoins) => setCoins(newCoins)}
      />
    </main>
  );
}

