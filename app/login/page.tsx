import { LoginForm } from "@/components/auth/login-form";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <div className="mx-auto flex min-h-screen max-w-sm flex-col items-center justify-center px-6">
      <h1 className="font-display mb-8 text-4xl tracking-tight text-[var(--candy-ink,inherit)]">Tricky Quiz</h1>
      <LoginForm next={next ?? "/"} />
    </div>
  );
}
