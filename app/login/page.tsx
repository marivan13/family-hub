import { getDevLoginEmail } from "@/lib/dev-login";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  const devEmail = getDevLoginEmail();

  return (
    <main className="flex flex-1 items-center justify-center bg-zinc-50 px-4 dark:bg-zinc-950">
      <div className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          Family Hub
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Enter your email and we&apos;ll send you a magic link to sign in.
        </p>

        <LoginForm devEmail={devEmail} />
      </div>
    </main>
  );
}
