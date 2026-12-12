import { Suspense } from "react";
import { Logo } from "@/components/shell/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="pitch-lines relative flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="pointer-events-none absolute left-1/2 top-0 h-[360px] w-[680px] -translate-x-1/2 rounded-full bg-accent/10 blur-[120px]" />
      <div className="relative mb-8"><Logo /></div>
      <div className="relative w-full max-w-[420px]">
        <Suspense>{children}</Suspense>
      </div>
    </div>
  );
}
