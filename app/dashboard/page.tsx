import type { Metadata } from "next";
import LandingScreen from "@/components/dashboard/landing-screen";

export const metadata: Metadata = {
  title: "Dashboard | Project Mewtwo",
  description: "ACM Knows Ball - Pokémon & Sports trivia battle arena",
};

export default function DashboardPage() {
  return <LandingScreen />;
}
