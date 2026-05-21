"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import {
  AUTH_RATE_LIMIT_COOLDOWN_MS,
  getAuthErrorMessage,
  getStoredAuthRateLimitRemainingMs,
  isRateLimitError,
  storeAuthRateLimitCooldown,
} from "@/lib/supabase/authErrors";
import { showToast } from "@/components/common/Toast";
import { Mail, Lock, ArrowRight, Loader } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();
  const [isLoading, setIsLoading] = useState(false);
  const [isCoolingDown, setIsCoolingDown] = useState(false);
  const cooldownTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  useEffect(() => {
    const remainingCooldownMs = getStoredAuthRateLimitRemainingMs();

    if (remainingCooldownMs > 0) {
      startCooldown(remainingCooldownMs, false);
    }

    return () => {
      if (cooldownTimerRef.current) {
        clearTimeout(cooldownTimerRef.current);
      }
    };
  }, []);

  const startCooldown = (
    cooldownMs = AUTH_RATE_LIMIT_COOLDOWN_MS,
    shouldStoreCooldown = true
  ) => {
    setIsCoolingDown(true);

    if (shouldStoreCooldown) {
      storeAuthRateLimitCooldown(cooldownMs);
    }

    if (cooldownTimerRef.current) {
      clearTimeout(cooldownTimerRef.current);
    }

    cooldownTimerRef.current = setTimeout(() => {
      setIsCoolingDown(false);
      cooldownTimerRef.current = null;
    }, cooldownMs);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isCoolingDown) {
      showToast(getAuthErrorMessage({ status: 429 }, "login"), "error");
      return;
    }

    if (!formData.email.trim()) {
      showToast("Please enter your email", "error");
      return;
    }
    if (!formData.password) {
      showToast("Please enter your password", "error");
      return;
    }

    try {
      setIsLoading(true);
      const { error } = await supabase.auth.signInWithPassword({
        email: formData.email,
        password: formData.password,
      });

      if (error) {
        if (isRateLimitError(error)) {
          startCooldown();
        }

        showToast(getAuthErrorMessage(error, "login"), "error");
      } else {
        showToast("Login successful!", "success");
        router.push("/");
      }
    } catch (error) {
      console.error("Login error:", error);
      showToast(getAuthErrorMessage(error, "login"), "error");
    } finally {
      setIsLoading(false);
    }
  };

  const isSubmitDisabled = isLoading || isCoolingDown;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-600 to-blue-400 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="h-12 w-12 rounded bg-white flex items-center justify-center text-blue-600 font-bold text-xl mx-auto mb-4">
            ✈
          </div>
          <h1 className="text-3xl font-bold text-white">Flight Booking</h1>
          <p className="text-blue-100 mt-2">Sign in to your account</p>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-xl p-8">
          {/* Email */}
          <div className="mb-6">
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
              <Mail size={16} className="inline mr-2" />
              Email Address
            </label>
            <input
              id="email"
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              className="input"
              placeholder="you@example.com"
              disabled={isSubmitDisabled}
              required
            />
          </div>

          {/* Password */}
          <div className="mb-6">
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
              <Lock size={16} className="inline mr-2" />
              Password
            </label>
            <input
              id="password"
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              className="input"
              placeholder="Your password"
              disabled={isSubmitDisabled}
              required
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isSubmitDisabled}
            className="btn-primary w-full flex items-center justify-center gap-2 mb-4"
          >
            {isLoading ? (
              <>
                <Loader size={18} className="animate-spin" />
                Signing In...
              </>
            ) : (
              <>
                Sign In
                <ArrowRight size={18} />
              </>
            )}
          </button>

          {/* Signup Link */}
          <div className="text-center">
            <p className="text-gray-600">
              Don&apos;t have an account?{" "}
              <Link href="/auth/signup" className="text-blue-600 font-semibold hover:text-blue-700">
                Sign up
              </Link>
            </p>
          </div>
        </form>

        {/* Demo Credentials */}
        <div className="mt-6 bg-blue-100 rounded-lg p-4 text-blue-900">
          <p className="text-sm font-semibold mb-2">Demo Credentials:</p>
          <p className="text-sm">Email: test@example.com</p>
          <p className="text-sm">Password: Test@123456</p>
        </div>
      </div>
    </div>
  );
}
