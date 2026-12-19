import Link from "next/link";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { ArrowRight, LayoutDashboard } from "lucide-react";

import { createClient } from "@/utils/supabase/server";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "cn";

async function checkIsLoggedIn(): Promise<boolean> {
  await connection();

  try {
    const cookieStore = await cookies();
    const supabase = createClient(cookieStore);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return !!user;
  } catch {
    return false;
  }
}

export async function AuthNavActions() {
  const isLoggedIn = await checkIsLoggedIn();

  if (isLoggedIn) {
    return (
      <Link
        href="/dashboard"
        className={cn(
          buttonVariants({ size: "sm" }),
          "group gap-1.5 rounded-full px-4 font-medium shadow-sm transition-transform hover:-translate-y-px",
        )}
      >
        <LayoutDashboard className="size-3.5" />
        Go to Dashboard
      </Link>
    );
  }

  return (
    <Link
      href="/login"
      className={cn(
        buttonVariants({ size: "sm" }),
        "group gap-1.5 rounded-full px-4 font-medium shadow-sm transition-transform hover:-translate-y-px",
      )}
    >
      Log in
      <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}

export async function AuthHeroCta() {
  const isLoggedIn = await checkIsLoggedIn();

  if (isLoggedIn) {
    return (
      <Link
        href="/dashboard"
        className={cn(
          buttonVariants({ size: "lg" }),
          "group h-11 rounded-full px-6 gap-2 font-semibold shadow-md shadow-primary/20 transition-all hover:-translate-y-0.5",
        )}
      >
        <LayoutDashboard className="size-4" />
        Go to Dashboard
        <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
      </Link>
    );
  }

  return (
    <Link
      href="/login"
      className={cn(
        buttonVariants({ size: "lg" }),
        "group h-11 rounded-full px-6 gap-2 font-semibold shadow-md shadow-primary/20 transition-all hover:-translate-y-0.5",
      )}
    >
      Log in to PrepPlace
      <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}

export function AuthNavSkeleton() {
  return <div className="h-8 w-32 rounded-full bg-muted animate-pulse" />;
}
