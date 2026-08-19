import { ViewTransition } from "react";
import { LoginForm } from "@/components/auth/login-form";
import { DuelStage } from "@/components/quiz/duel-stage";
import { navTransition } from "@/lib/nav/transition";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <>
      <DuelStage />
      <ViewTransition {...navTransition}>
        <div className="relative z-10 mx-auto flex min-h-screen max-w-sm flex-col items-center justify-center px-6">
          <h1 className="candy-title duel-boing mb-8 text-6xl sm:text-7xl" style={{ color: "var(--candy-gold)" }}>
            Tricky Quiz
          </h1>
          <LoginForm next={next ?? "/"} />
        </div>
      </ViewTransition>
    </>
  );
}
