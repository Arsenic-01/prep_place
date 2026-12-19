"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { User, LogOut, LayoutDashboard } from "lucide-react";

import { createClient } from "@/utils/supabase/client";
import { Button } from "@/components/ui/button";

export function ProfileWidget() {
  const router = useRouter();
  const supabase = createClient();

  const [email, setEmail] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  // Fetch the user session securely on the client side
  useEffect(() => {
    setIsMounted(true);

    const checkUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      setEmail(user?.email || null);
    };

    checkUser();

    // Listen for login/logout events across the app
    const { data: authListener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setEmail(session?.user?.email || null);
      },
    );

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [supabase]);

  // Prevent hydration mismatch and hide if no user is logged in
  if (!isMounted || !email) return null;

  const handleSignOut = async () => {
    setIsSigningOut(true);
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  return (
    <div className="fixed bottom-6 left-6 z-50">
      {/* Dialog / Popover Menu */}
      {isOpen && (
        <div className="absolute bottom-16 left-0 mb-2 w-64 rounded-xl border bg-card p-4 text-card-foreground shadow-lg transition-all animate-in slide-in-from-bottom-2">
          <div className="mb-4">
            <p className="text-sm font-semibold">Signed in as</p>
            <p className="truncate text-sm text-muted-foreground">{email}</p>
          </div>

          <div className="flex flex-col gap-2">
            <Button
              variant="outline"
              className="w-full justify-start gap-2"
              onClick={() => {
                setIsOpen(false);
                router.push("/dashboard");
              }}
            >
              <LayoutDashboard className="h-4 w-4" />
              Dashboard
            </Button>

            <Button
              variant="destructive"
              className="w-full justify-start gap-2"
              onClick={handleSignOut}
              disabled={isSigningOut}
            >
              <LogOut className="h-4 w-4" />
              {isSigningOut ? "Signing out..." : "Sign out"}
            </Button>
          </div>
        </div>
      )}

      {/* Floating Action Button */}
      <Button
        onClick={() => setIsOpen(!isOpen)}
        size="icon"
        className="h-14 w-14 rounded-full shadow-lg transition-transform hover:scale-105"
      >
        <User className="h-6 w-6" />
        <span className="sr-only">Toggle Profile Menu</span>
      </Button>
    </div>
  );
}
