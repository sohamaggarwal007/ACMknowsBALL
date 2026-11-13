import LandingScreen from "./components/landing-screen";

export default async function Home() {
  await new Promise((resolve) => setTimeout(resolve, 5000));

  return <LandingScreen />;
}
