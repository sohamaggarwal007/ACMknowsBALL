import { Suspense } from "react";
import type { Metadata } from "next";
import AuthScreen from "@/components/auth/auth-screen";

export const metadata: Metadata = {
  title: "Project Mewtwo | ACM Knows Ball",
  description: "Sign in to Project Mewtwo - Pokémon Trivia Arena by ACM Thapar",
};

export default function Home() {
  return (
    <Suspense fallback={null}>
      <AuthScreen />
    </Suspense>
  );
}
