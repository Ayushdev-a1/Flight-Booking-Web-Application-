"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useUserStore } from "@/store/userStore";
import Navigation from "@/components/layout/Navigation";
import Toast from "@/components/common/Toast";
import InstallPrompt from "@/components/pwa/InstallPrompt";

export function RootLayoutClient({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isInitialized, setIsInitialized] = useState(false);
  const { setUser, setIsAuthenticated, setSessionToken } = useUserStore();
  const supabase = createClient();

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (session?.access_token) {
          setSessionToken(session.access_token);
        } else {
          setSessionToken(null);
        }

        const {
          data: { user: verifiedUser },
        } = await supabase.auth.getUser();

        if (verifiedUser) {
          setUser({
            id: verifiedUser.id,
            email: verifiedUser.email || "",
            user_metadata: verifiedUser.user_metadata,
          });
          setIsAuthenticated(true);
        } else {
          setIsAuthenticated(false);
        }
      } catch (error) {
        console.error("Auth check failed:", error);
        setIsAuthenticated(false);
      } finally {
        setIsInitialized(true);
      }
    };

    checkAuth();

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setSessionToken(session?.access_token ?? null);

      if (session?.user) {
        setUser({
          id: session.user.id,
          email: session.user.email || "",
          user_metadata: session.user.user_metadata,
        });
        setIsAuthenticated(true);
      } else {
        setUser(null);
        setIsAuthenticated(false);
      }
    });

    return () => {
      subscription?.unsubscribe();
    };
  }, [supabase, setUser, setIsAuthenticated, setSessionToken]);

  if (!isInitialized) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="mb-4 h-12 w-12 rounded-full bg-blue-600 mx-auto animate-spin" />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Navigation />
      <main className="min-h-screen bg-gray-50">
        {children}
      </main>
      <Toast />
      <InstallPrompt />
    </>
  );
}
