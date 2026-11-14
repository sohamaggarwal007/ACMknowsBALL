import Link from "next/link";
import PixelButton from "../components/pixel-button";

export default function HealthCenter() {
  return (
    <main className="min-h-screen w-full bg-[url('/landing_page_background.png')] bg-cover bg-center bg-no-repeat [image-rendering:pixelated] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border-4 border-[#3e1d08] bg-[#6d3b14] p-2 shadow-[0_8px_0_#2b1203,0_12px_24px_rgba(0,0,0,0.6)]">
        <div className="rounded-xl border-2 border-[#8b4513] bg-gradient-to-b from-[#8f4e20] to-[#6a3411] p-6 text-center text-white">
          <h1 className="text-2xl font-black tracking-wider text-[#ffe272] uppercase">
            HEALTH CENTER
          </h1>
          <p className="mt-2 text-sm text-[#fffde8]/90">
            Welcome to the Pokémon Recovery Center. Restore your Pokémon team to maximum battle readiness.
          </p>

          <div className="mt-6 flex flex-col gap-3">
            <PixelButton variant="green" size="md">
              HEAL ALL POKEMON
            </PixelButton>

            <Link href="/" className="inline-block">
              <PixelButton variant="yellow" size="md" className="w-full">
                BACK TO ARENA
              </PixelButton>
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}

