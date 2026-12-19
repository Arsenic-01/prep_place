import Link from "next/link";
import { ArrowLeft, BookOpen, ShieldCheck } from "lucide-react";
import { LoginForm } from "@/components/auth/login-form";
import { AuthBrandShowcase } from "@/components/auth/auth-shell-motion";
import { ThemeToggle } from "@/components/layout/theme-toggle";

export default function LoginPage() {
  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-background overflow-x-clip">
      {/* Left Panel */}
      <div className="hidden lg:flex lg:col-span-6 relative overflow-hidden flex-col justify-between p-12 border-r border-border/70 bg-gradient-to-br from-primary/8 via-background to-violet-500/8">
        <div className="bg-grid-pattern absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_85%_80%_at_30%_30%,#000_55%,transparent_100%)]" />
        <div className="animate-slow-drift pointer-events-none absolute -top-28 -left-24 h-80 w-80 rounded-full bg-primary/15 blur-3xl" />
        <div className="animate-slow-drift-delayed pointer-events-none absolute bottom-10 right-10 h-72 w-72 rounded-full bg-violet-500/12 blur-3xl" />

        <Link
          href="/"
          className="relative flex items-center gap-2.5 w-fit group"
        >
          <img
            src="/prepplace-icon.png"
            alt="PrepPlace"
            className="size-9 rounded-xl object-contain transition-transform group-hover:scale-105"
          />
          <span className="font-bold text-base tracking-tight">PrepPlace</span>
        </Link>

        <div className="relative flex-1 flex items-center justify-center w-full">
          <AuthBrandShowcase />
        </div>

        <div className="relative flex items-center gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="size-4 text-primary" />
          Secure sign-in for students, recruiters, and placement staff
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="lg:col-span-6 flex flex-col p-6 sm:p-10 relative">
        <div className="flex items-center justify-end">
          <ThemeToggle />
        </div>

        <div className="flex-1 flex flex-col items-center justify-center py-10">
          <LoginForm className="w-full max-w-md" />
          <p className="mt-6 text-xs text-muted-foreground text-center max-w-xs">
            Need an account? Contact your college placement cell.
          </p>
        </div>
      </div>
    </div>
  );
}
