import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { TrackfolioApp } from "@/components/trackfolio-app";

export default async function Home() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  return (
    <main>
      <TrackfolioApp />
    </main>
  );
}
