"use client";

import React, { useState, useEffect, useRef } from "react";
import { GrainGradient } from "@paper-design/shaders-react";
import { cn } from "@/lib/utils";
import {
  auth,
  signInWithGoogle,
  signInWithEmail,
  signUpWithEmail,
  sendPasswordReset,
  signOutUser,
  sendVerificationCodeEmail,
  onAuthStateChanged,
} from "@/lib/firebase";
import {
  X,
  Eye,
  EyeOff,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import Link from "next/link";

// Ultra-premium, lightweight Dot Matrix Canvas (60fps, zero-dependency)
function CanvasDotMatrix({
  dotSize = 1.8,
  spacing = 22,
  speed = 0.0012,
  className = "",
  reverse = false,
}) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId;
    let width = 0;
    let height = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      width = parent.clientWidth;
      height = parent.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const start = performance.now();

    const render = (now) => {
      const elapsed = (now - start) * speed;
      ctx.clearRect(0, 0, width, height);

      const cols = Math.ceil(width / spacing) + 1;
      const rows = Math.ceil(height / spacing) + 1;
      const centerX = width / 2;
      const centerY = height / 2;
      const maxDist = Math.hypot(centerX, centerY) || 1;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * spacing;
          const y = r * spacing;

          const dist = Math.hypot(x - centerX, y - centerY);
          const normDist = dist / maxDist;

          // Wave pulse effect
          const wave = reverse
            ? Math.sin(normDist * 7 + elapsed * 3.5)
            : Math.sin(normDist * 7 - elapsed * 3.5);

          // Organic shimmer
          const seed = Math.sin(c * 12.9898 + r * 78.233) * 43758.5453;
          const twinkle = (Math.sin(elapsed * 2.5 + seed) + 1) * 0.5;

          const baseAlpha = 0.04 + Math.max(0, wave * 0.38) * (twinkle * 0.5 + 0.5);
          const alpha = Math.max(0.02, Math.min(0.65, baseAlpha));

          ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(x, y, dotSize, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, [dotSize, spacing, speed, reverse]);

  return (
    <canvas
      ref={canvasRef}
      className={cn("absolute inset-0 pointer-events-none w-full h-full", className)}
      style={{ width: "100%", height: "100%" }}
    />
  );
}

export function AuthModal({ isOpen, onClose, initialMode = "signup" }) {
  const [mode, setMode] = useState(initialMode); // "signup" | "signin" | "forgot" | "profile" | "pathway" | "code" | "success"
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [receiveUpdates, setReceiveUpdates] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(true);
  const [agreePrivacy, setAgreePrivacy] = useState(true);
  const [isInAppBrowser, setIsInAppBrowser] = useState(false);
  const [copiedPageUrl, setCopiedPageUrl] = useState(false);

  const [loading, setLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [currentUser, setCurrentUser] = useState(null);
  const [shaderMounted, setShaderMounted] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth <= 768);
    check();
    try {
      const ua = navigator.userAgent || "";
      setIsInAppBrowser(/Instagram|FBAN|FBAV|Snapchat|Line\/|LinkedInApp/i.test(ua));
    } catch (_) {}
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  // 6-Digit Email Verification Code State
  const [code, setCode] = useState(["", "", "", "", "", ""]);
  const codeInputRefs = useRef([]);
  const [pendingSignup, setPendingSignup] = useState(null); // { email, password, fullName, code }
  const [resendCooldown, setResendCooldown] = useState(0);

  // Auto-focus first input on code screen
  useEffect(() => {
    if (mode === "code") {
      const t = setTimeout(() => {
        if (codeInputRefs.current[0]) {
          codeInputRefs.current[0].focus();
        }
      }, 350);
      return () => clearTimeout(t);
    }
  }, [mode]);

  // Resend countdown timer
  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendCooldown]);

  const handleCodeChange = (index, value) => {
    const val = value.replace(/[^0-9]/g, "");
    if (val.length <= 1) {
      const newCode = [...code];
      newCode[index] = val;
      setCode(newCode);

      // Focus next input if digit entered
      if (val && index < 5) {
        codeInputRefs.current[index + 1]?.focus();
      }

      // Check if complete 6-digit code
      if (index === 5 && val) {
        const full = newCode.join("");
        if (full.length === 6 && !newCode.includes("")) {
          setTimeout(() => {
            handleVerifyCode(full);
          }, 150);
        }
      }
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace") {
      if (!code[index] && index > 0) {
        codeInputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      codeInputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      e.preventDefault();
      codeInputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const raw = (e.clipboardData || window.clipboardData)?.getData("text") || "";
    const clean = raw.replace(/[^0-9]/g, "").slice(0, 6);
    if (!clean) return;
    const newCode = [...code];
    for (let i = 0; i < 6; i++) {
      newCode[i] = clean[i] || "";
    }
    setCode(newCode);
    if (clean.length === 6) {
      codeInputRefs.current[5]?.focus();
      setTimeout(() => {
        handleVerifyCode(clean);
      }, 150);
    } else {
      const nextIdx = Math.min(clean.length, 5);
      codeInputRefs.current[nextIdx]?.focus();
    }
  };

  const handleResendCode = async () => {
    if (resendCooldown > 0 || !pendingSignup) return;
    setLoading(true);
    setError("");
    setSuccess("");
    try {
      const newOtp = String(Math.floor(100000 + Math.random() * 900000));
      setPendingSignup((prev) => ({ ...prev, code: newOtp }));
      await sendVerificationCodeEmail(pendingSignup.email, newOtp, pendingSignup.fullName);
      setSuccess("A new 6-digit verification code has been sent to your email.");
      setResendCooldown(45);
      setCode(["", "", "", "", "", ""]);
      setTimeout(() => {
        codeInputRefs.current[0]?.focus();
      }, 100);
    } catch (err) {
      setError("Failed to resend code: " + (err.message || "Please try again later."));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async (overrideCode) => {
    const entered = typeof overrideCode === "string" ? overrideCode : code.join("");
    if (entered.length < 6) {
      setError("Please enter the complete 6-digit verification code.");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      if (!pendingSignup || entered !== pendingSignup.code) {
        throw new Error("Invalid verification code. Please check your email and try again.");
      }

      // Verification matched! Create verified user account in Firebase
      const u = await signUpWithEmail(pendingSignup.email, pendingSignup.password, pendingSignup.fullName);

      if (typeof window !== "undefined") {
        const name = pendingSignup.fullName || u?.displayName || u?.email?.split("@")[0] || "Delegate";
        localStorage.setItem("resolve_user_name", name);
        localStorage.setItem("resolve_user_email", pendingSignup.email || "");
        localStorage.setItem("resolve_user_verified", "true");
        if (window.autofillAllKnownFields && u) window.autofillAllKnownFields(u);
      }

      setSuccess("Email verified successfully! Welcome to Resolve MUN 2.0.");
      setMode("success");
    } catch (err) {
      setError(err.message || "Verification failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const completeAuthFlow = () => {
    if (onClose) onClose();
    if (typeof window !== "undefined") {
      const target = window.pendingPathway;
      window.pendingPathway = null;
      setTimeout(() => {
        if (target && target !== "SCROLL_TO_PASSES") {
          if (window.selectPathway) window.selectPathway(target);
        } else {
          if (window.scrollToPassesSection) {
            window.scrollToPassesSection();
          } else {
            const el = document.getElementById("delegate-pass");
            if (el) {
              const top = el.getBoundingClientRect().top + window.scrollY - 64;
              window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
            }
          }
        }
      }, 180);
    }
  };

  // Auto-transition to target ticket modal or passes section from celebration screen
  useEffect(() => {
    if (mode === "success") {
      const t = setTimeout(() => {
        completeAuthFlow();
      }, 1100);
      return () => clearTimeout(t);
    }
  }, [mode]);

  // Firebase auth state subscription
  useEffect(() => {
    setShaderMounted(true);
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        setCurrentUser({
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          displayName: firebaseUser.displayName || firebaseUser.email?.split("@")[0] || "Delegate",
          photoURL: firebaseUser.photoURL || "",
        });
      } else {
        setCurrentUser(null);
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode || (currentUser ? "profile" : "signup"));
      setError("");
      setSuccess("");
    }
  }, [isOpen, initialMode, currentUser]);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === "Escape" && isOpen) onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
      setError("");
      setSuccess("");
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleEmailAuth = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setError("");
    setSuccess("");

    if (mode === "signup") {
      if (!agreeTerms || !agreePrivacy) {
        setError("Please check both the Terms & Conditions and Privacy Policy boxes to proceed.");
        return;
      }
    }

    setLoading(true);

    try {
      if (mode === "forgot") {
        if (!email) throw new Error("Please enter your email address.");
        await sendPasswordReset(email);
        setSuccess("Password reset instructions have been sent to your email.");
        setLoading(false);
        return;
      }

      if (mode === "signup") {
        if (!email || !password) throw new Error("Please fill in your email and password.");
        if (password.length < 6) throw new Error("Password must be at least 6 characters.");

        const fullName = `${firstName} ${lastName}`.trim() || "Delegate";

        // Create account directly in Firebase Auth & dispatch real native Firebase verification email
        const u = await signUpWithEmail(email.trim(), password, fullName);

        try {
          if (u) {
            const { sendEmailVerification } = await import("firebase/auth");
            await sendEmailVerification(u);
          }
        } catch (verifyErr) {
          console.warn("[AuthModal] Firebase verification email notice:", verifyErr?.message || verifyErr);
        }

        if (typeof window !== "undefined") {
          const resolvedName = fullName || u?.displayName || email.trim().split("@")[0] || "Delegate";
          localStorage.setItem("resolve_user_name", resolvedName);
          localStorage.setItem("resolve_user_email", email.trim());
          localStorage.setItem("resolve_user_verified", "true");
          if (window.autofillAllKnownFields && u) window.autofillAllKnownFields(u);
        }

        setSuccess(`Account created! A verification link has been sent to ${email.trim()}.`);
        setMode("success");
        setLoading(false);
        return;
      } else {
        // Sign in mode
        if (!email || !password) throw new Error("Please enter both email and password.");
        const u = await signInWithEmail(email, password);

        if (typeof window !== "undefined" && u) {
          const name = u.displayName || u.email?.split("@")[0] || "Delegate";
          localStorage.setItem("resolve_user_name", name);
          localStorage.setItem("resolve_user_email", u.email || "");
          localStorage.setItem("resolve_user_photo", u.photoURL || "");
          localStorage.setItem("resolve_user_verified", "true");
          if (window.autofillAllKnownFields) window.autofillAllKnownFields(u);
        }
        setSuccess("Signed in successfully!");
        setTimeout(() => {
          completeAuthFlow();
        }, 350);
      }
    } catch (err) {
      let msg = err.message || "Authentication failed.";
      if (
        mode === "signup" &&
        (err.code === "auth/email-already-in-use" || err.message?.includes("email-already-in-use"))
      ) {
        try {
          const existingUser = await signInWithEmail(email.trim(), password);
          if (typeof window !== "undefined" && existingUser) {
            const name = existingUser.displayName || `${firstName} ${lastName}`.trim() || existingUser.email?.split("@")[0] || "Delegate";
            localStorage.setItem("resolve_user_name", name);
            localStorage.setItem("resolve_user_email", existingUser.email || email.trim());
            localStorage.setItem("resolve_user_photo", existingUser.photoURL || "");
            localStorage.setItem("resolve_user_verified", "true");
            if (window.autofillAllKnownFields) window.autofillAllKnownFields(existingUser);
          }
          setSuccess("Welcome back! Signed in successfully.");
          setTimeout(() => {
            completeAuthFlow();
          }, 300);
          return;
        } catch (_) {
          setMode("signin");
          setError("An account with this email already exists — enter your password to sign in (or tap 'Forgot password?').");
          return;
        }
      }
      if (err.code === "auth/invalid-credential" || err.message?.includes("invalid-credential")) {
        msg = "Invalid email or password. Please check your credentials.";
      } else if (err.code === "auth/email-already-in-use" || err.message?.includes("email-already-in-use")) {
        msg = "An account with this email already exists. Please sign in.";
      } else if (err.code === "auth/user-not-found") {
        msg = "No account found with this email. Please sign up.";
      } else if (err.code === "auth/wrong-password") {
        msg = "Incorrect password. Please try again.";
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSocialAuth = async () => {
    setError("");
    setSuccess("");
    setAgreeTerms(true);
    setAgreePrivacy(true);

    setSocialLoading(true);
    try {
      const u = await signInWithGoogle();
      if (!u) {
        // Redirect flow started
        return;
      }
      if (typeof window !== "undefined" && u) {
        const name = u.displayName || u.email?.split("@")[0] || "Delegate";
        localStorage.setItem("resolve_user_name", name);
        localStorage.setItem("resolve_user_email", u.email || "");
        localStorage.setItem("resolve_user_photo", u.photoURL || "");
        localStorage.setItem("resolve_user_verified", "true");
        if (window.autofillAllKnownFields) window.autofillAllKnownFields(u);
      }
      setSuccess("Signed in with Google successfully!");

      setTimeout(() => {
        completeAuthFlow();
      }, 350);
    } catch (err) {
      let msg = err.message || "Google sign-in failed.";
      if (msg.includes("popup-closed") || msg.includes("cancelled")) {
        msg = "Google sign-in was cancelled. Please try again.";
      } else if (msg.includes("popup-blocked")) {
        msg = "Popup was blocked. Please allow popups for this site and try again.";
      }
      setError(msg);
    } finally {
      setSocialLoading(false);
    }
  };

  const handlePathwaySelect = (track) => {
    if (typeof window !== "undefined") {
      localStorage.setItem("resolve_selection_opened", "true");
    }
    onClose();

    if (typeof window !== "undefined") {
      if (track === "delegate") {
        if (window.selectPathway) window.selectPathway("delegate");
        else if (window.openRegistration) window.openRegistration();
      } else if (track === "delegation") {
        if (window.selectPathway) window.selectPathway("delegation");
        else if (window.openDelRegistration) window.openDelRegistration();
      } else if (track === "secretariat") {
        if (window.selectPathway) window.selectPathway("secretariat");
        else {
          const m = document.getElementById("secretariatModal");
          if (m) m.classList.add("active");
        }
      } else if (track === "oc") {
        if (window.selectPathway) window.selectPathway("oc");
        else if (window.openOcModal) window.openOcModal();
        else {
          const m = document.getElementById("ocModal");
          if (m) { m.classList.add("active"); document.body.style.overflow = "hidden"; }
        }
      }
    }
  };

  const handleSignOut = async () => {
    try {
      await signOutUser();
      setSuccess("Signed out successfully.");
      setMode("signin");
    } catch (err) {
      setError(err.message || "Failed to sign out.");
    }
  };

  const switchMode = (m) => {
    setMode(m);
    setError("");
    setSuccess("");
  };

  const isSignupLocked = mode === "signup" && (!agreeTerms || !agreePrivacy);

  return (
    <div
      className="fixed inset-0 z-[99999] flex items-start sm:items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-xl overflow-y-auto overscroll-contain select-none font-sans"
      role="dialog"
      aria-modal="true"
    >
      {/* Background click dismiss */}
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />

      {/* Main Two-Column Container */}
      <div className="relative z-10 my-auto w-full max-w-[780px] h-auto max-h-[88dvh] sm:max-h-[92vh] rounded-2xl border border-white/25 bg-[#050505] shadow-[0_30px_90px_rgba(0,0,0,0.95),0_0_0_1px_rgba(255,255,255,0.08)] overflow-y-auto md:overflow-hidden grid md:grid-cols-[1.14fr_0.86fr] transition-all duration-300 ease-out">
        
        {/* Rounded-Edge Square High-Visibility Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-3 right-3 z-40 w-9 h-9 rounded-xl bg-black hover:bg-white text-white hover:text-black border border-white/25 hover:border-white flex items-center justify-center transition-all duration-200 cursor-pointer shadow-[0_4px_20px_rgba(0,0,0,0.8)] active:scale-95 group"
        >
          <X className="w-4 h-4 transition-colors" strokeWidth={2.2} />
        </button>

        {/* ── LEFT COLUMN ── */}
        <div className="relative flex flex-col justify-center overflow-y-auto md:overflow-hidden px-5 py-5 sm:px-6 sm:py-5 border-b md:border-b-0 md:border-r border-white/15 max-h-[92vh]">
          {/* Ambient Dot Matrix Canvas during Code & Success modes (Desktop only) */}
          {!isMobile && (mode === "code" || mode === "success") && (
            <CanvasDotMatrix
              dotSize={1.8}
              spacing={22}
              reverse={mode === "success"}
              className="opacity-20"
            />
          )}

          <div key={mode} className="relative z-10 auth-phase w-full max-w-[360px] mx-auto my-auto py-1">
            
            {/* 1. CODE VERIFICATION VIEW (Ultra-Premium Sculpted Tiles & Thin Borders) */}
            {mode === "code" && (
              <section className="space-y-4 text-center" aria-labelledby="code-title">
                {/* Top Nav Back Link */}
                <div className="flex items-center justify-between text-left">
                  <button
                    type="button"
                    onClick={() => {
                      setMode("signup");
                      setCode(["", "", "", "", "", ""]);
                      setError("");
                      setSuccess("");
                    }}
                    className="group inline-flex items-center gap-1.5 text-xs font-medium text-white/55 hover:text-white transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform text-white/50 group-hover:text-white" />
                    <span>Back to sign up</span>
                  </button>
                  <span className="text-[10px] font-mono tracking-[0.2em] text-white/80 uppercase font-semibold px-2.5 py-0.5 rounded-full bg-white/[0.06] border border-white/20">
                    VERIFY EMAIL
                  </span>
                </div>

                {/* Header */}
                <div className="space-y-1.5 pt-1 text-center">
                  <h1 id="code-title" className="font-sans text-2xl sm:text-[28px] font-bold tracking-tight text-white leading-tight">
                    We sent you a code
                  </h1>
                  <p className="text-xs sm:text-[13px] text-white/55 font-normal leading-relaxed max-w-[32ch] mx-auto font-sans">
                    Please enter the 6-digit code sent to{" "}
                    <strong className="text-white font-medium">{pendingSignup?.email || email}</strong>
                  </p>
                </div>

                {/* Feedback Alerts */}
                {error && (
                  <div className="p-3 rounded-xl bg-white/[0.05] border border-white/30 text-white text-xs flex items-start gap-2 text-left animate-in fade-in duration-150">
                    <AlertCircle className="w-4 h-4 shrink-0 text-white mt-0.5" />
                    <span className="leading-snug">{error}</span>
                  </div>
                )}
                {success && (
                  <div className="p-3 rounded-xl bg-white/[0.05] border border-white/30 text-white text-xs flex items-start gap-2 text-left animate-in fade-in duration-150">
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-white mt-0.5" />
                    <span className="leading-snug">{success}</span>
                  </div>
                )}

                {/* 6 Individual Sculpted Digit Tiles with Thin Borders */}
                <div className="w-full py-2">
                  <div className="flex items-center justify-center gap-2 sm:gap-2.5 max-w-[320px] mx-auto">
                    {code.map((digit, i) => (
                      <div
                        key={i}
                        className={cn(
                          "relative w-10 sm:w-11 h-12 sm:h-13 rounded-xl border transition-all duration-200 flex items-center justify-center bg-[#0a0a0a] shadow-[0_2px_8px_rgba(0,0,0,0.6)]",
                          digit
                            ? "border-white bg-white/[0.08] shadow-[0_0_15px_rgba(255,255,255,0.18)]"
                            : "border-white/20 hover:border-white/40 focus-within:border-white focus-within:bg-[#121212] focus-within:shadow-[0_0_20px_rgba(255,255,255,0.18)]"
                        )}
                      >
                        <input
                          ref={(el) => {
                            codeInputRefs.current[i] = el;
                          }}
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          maxLength={1}
                          value={digit}
                          onChange={(e) => handleCodeChange(i, e.target.value)}
                          onKeyDown={(e) => handleKeyDown(i, e)}
                          onPaste={handlePaste}
                          className="w-full h-full text-center text-xl sm:text-2xl bg-transparent text-white border-none focus:outline-none focus:ring-0 appearance-none font-mono font-bold"
                          style={{ caretColor: "transparent" }}
                          aria-label={`Verification digit ${i + 1}`}
                        />
                        {!digit && (
                          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                            <span className="text-xl sm:text-2xl text-white/25 font-mono font-light">
                              •
                            </span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Resend Code Link */}
                <div className="pt-0.5">
                  <button
                    type="button"
                    onClick={handleResendCode}
                    disabled={resendCooldown > 0 || loading}
                    className={`text-xs sm:text-[13px] transition-all font-sans font-medium ${
                      resendCooldown > 0
                        ? "text-white/35 cursor-not-allowed"
                        : "text-white/60 hover:text-white cursor-pointer underline underline-offset-4 hover:scale-[1.02] active:scale-[0.98]"
                    }`}
                  >
                    {resendCooldown > 0 ? `Resend code in ${resendCooldown}s` : "Resend code"}
                  </button>
                </div>

                {/* Action Buttons */}
                <div className="flex w-full gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMode("signup");
                      setCode(["", "", "", "", "", ""]);
                      setError("");
                      setSuccess("");
                    }}
                    className="w-[32%] rounded-xl bg-transparent border border-white/25 text-white font-bold px-4 py-3 text-xs sm:text-sm uppercase tracking-wider hover:bg-white/10 hover:border-white/50 active:scale-[0.98] transition-all cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => handleVerifyCode()}
                    disabled={!code.every((d) => d !== "") || loading}
                    className={`flex-1 rounded-xl font-bold py-3 text-xs sm:text-sm uppercase tracking-wider transition-all duration-300 flex items-center justify-center gap-2 ${
                      code.every((d) => d !== "") && !loading
                        ? "bg-white text-black border border-white hover:bg-zinc-200 cursor-pointer active:scale-[0.98] shadow-[0_0_25px_rgba(255,255,255,0.3)]"
                        : "bg-white/[0.04] text-white/35 border border-white/15 cursor-not-allowed"
                    }`}
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-black" />
                        <span>Verifying...</span>
                      </>
                    ) : (
                      <span>Continue</span>
                    )}
                  </button>
                </div>

                <p className="text-[11px] text-white/40 pt-2 leading-relaxed max-w-[34ch] mx-auto font-sans">
                  Entering the code will authenticate and activate your delegate profile.
                </p>
              </section>
            )}

            {/* 1B. CELEBRATION SUCCESS VIEW ("You're in!") */}
            {mode === "success" && (
              <section className="space-y-6 text-center py-4 animate-in fade-in zoom-in-95 duration-400" aria-labelledby="success-title">
                <div className="space-y-1.5">
                  <h1 id="success-title" className="text-3xl sm:text-[36px] font-bold leading-[1.1] tracking-tight text-white font-sans">
                    You&apos;re in!
                  </h1>
                  <p className="text-sm sm:text-base text-white/60 font-light">
                    Welcome to Resolve MUN 2026
                  </p>
                </div>

                <div className="py-6 flex items-center justify-center">
                  <div className="relative">
                    <div className="absolute inset-0 rounded-full bg-white/20 blur-xl animate-pulse" />
                    <div className="relative w-20 h-20 rounded-full bg-white flex items-center justify-center shadow-[0_0_50px_rgba(255,255,255,0.45)]">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-black" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={completeAuthFlow}
                  className="w-full rounded-xl bg-white text-black font-bold py-3.5 hover:bg-zinc-200 active:scale-[0.98] transition-all shadow-[0_0_30px_rgba(255,255,255,0.3)] cursor-pointer text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2"
                >
                  <span>Continue</span>
                  <ChevronRight className="w-4 h-4 text-black" />
                </button>
              </section>
            )}

            {/* 2. PATHWAY VIEW (Compact, Non-Scrollable & Thin Borders) */}
            {mode === "pathway" && (
              <section className="space-y-3" aria-labelledby="pathway-title">
                {/* Top Nav Back Link */}
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => switchMode(currentUser ? "profile" : "signup")}
                    className="group inline-flex items-center gap-1.5 text-xs font-medium text-white/50 hover:text-white transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform text-white/45 group-hover:text-white" />
                    <span>{currentUser ? "Back to profile" : "Back to sign in"}</span>
                  </button>
                  <span className="text-[10px] font-mono tracking-[0.2em] text-white/60 uppercase font-semibold">
                    HYDERABAD 2026
                  </span>
                </div>

                {/* Header */}
                <div>
                  <span className="block mb-1 text-[10px] font-mono font-medium tracking-[0.18em] uppercase text-white/60">Select your role</span>
                  <h1 id="pathway-title" className="font-sans text-2xl sm:text-[26px] font-bold tracking-tight text-white leading-tight">
                    How would you like to participate?
                  </h1>
                  <p className="mt-1 text-xs text-white/50 leading-relaxed font-sans max-w-[40ch]">
                    Choose an option below to register for Resolve MUN 2026.
                  </p>
                </div>

                <div className="space-y-2 pt-0.5" aria-label="Participation pathways">
                  {/* Delegate */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => handlePathwaySelect("delegate")}
                    onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); handlePathwaySelect("delegate"); } }}
                    className="group relative flex w-full items-center justify-between gap-3 rounded-xl border border-white/20 bg-[#0a0a0a] px-4 py-2.5 sm:py-3 text-left transition-all duration-200 hover:border-white hover:bg-[#141414] cursor-pointer active:scale-[0.99]"
                  >
                    <div className="space-y-0.5 min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-sans font-semibold text-sm text-white tracking-tight">
                          Delegate
                        </span>
                        <span className="text-[9px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-md bg-white/10 border border-white/20 text-white font-medium">
                          Individual
                        </span>
                      </div>
                      <span className="block text-xs text-white/50 leading-normal group-hover:text-white/80 transition-colors line-clamp-1">
                        Participate as an individual delegate in one committee.
                      </span>
                    </div>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/20 bg-white/[0.04] text-white/60 group-hover:text-black group-hover:bg-white group-hover:border-white transition-all" aria-hidden="true">
                      <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </div>

                  {/* Delegation */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => handlePathwaySelect("delegation")}
                    onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); handlePathwaySelect("delegation"); } }}
                    className="group relative flex w-full items-center justify-between gap-3 rounded-xl border border-white/20 bg-[#0a0a0a] px-4 py-2.5 sm:py-3 text-left transition-all duration-200 hover:border-white hover:bg-[#141414] cursor-pointer active:scale-[0.99]"
                  >
                    <div className="space-y-0.5 min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-sans font-semibold text-sm text-white tracking-tight">
                          Delegation
                        </span>
                        <span className="text-[9px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-md bg-white/10 border border-white/20 text-white font-medium">
                          School Team
                        </span>
                      </div>
                      <span className="block text-xs text-white/50 leading-normal group-hover:text-white/80 transition-colors line-clamp-1">
                        Register a group of delegates from your school or college.
                      </span>
                    </div>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/20 bg-white/[0.04] text-white/60 group-hover:text-black group-hover:bg-white group-hover:border-white transition-all" aria-hidden="true">
                      <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </div>

                  {/* Secretariat */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => handlePathwaySelect("secretariat")}
                    onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); handlePathwaySelect("secretariat"); } }}
                    className="group relative flex w-full items-center justify-between gap-3 rounded-xl border border-white/20 bg-[#0a0a0a] px-4 py-2.5 sm:py-3 text-left transition-all duration-200 hover:border-white hover:bg-[#141414] cursor-pointer active:scale-[0.99]"
                  >
                    <div className="space-y-0.5 min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-sans font-semibold text-sm text-white tracking-tight">
                          Secretariat
                        </span>
                        <span className="text-[9px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-md bg-white/10 border border-white/20 text-white font-medium">
                          Staff &amp; Board
                        </span>
                        <span className="text-[9px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-md bg-white text-black font-bold">
                          Free
                        </span>
                      </div>
                      <span className="block text-xs text-white/50 leading-normal group-hover:text-white/80 transition-colors line-clamp-1">
                        Apply to join the organizing team and leadership.
                      </span>
                    </div>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/20 bg-white/[0.04] text-white/60 group-hover:text-black group-hover:bg-white group-hover:border-white transition-all" aria-hidden="true">
                      <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </div>

                  {/* OC */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => handlePathwaySelect("oc")}
                    onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); handlePathwaySelect("oc"); } }}
                    className="group relative flex w-full items-center justify-between gap-3 rounded-xl border border-white/20 bg-[#0a0a0a] px-4 py-2.5 sm:py-3 text-left transition-all duration-200 hover:border-white hover:bg-[#141414] cursor-pointer active:scale-[0.99]"
                  >
                    <div className="space-y-0.5 min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-sans font-semibold text-sm text-white tracking-tight">
                          Organizing Committee
                        </span>
                        <span className="text-[9px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-md bg-white/10 border border-white/20 text-white font-medium">
                          Salaried Role
                        </span>
                      </div>
                      <span className="block text-xs text-white/50 leading-normal group-hover:text-white/80 transition-colors line-clamp-1">
                        Join the team that makes the conference happen.
                      </span>
                    </div>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/20 bg-white/[0.04] text-white/60 group-hover:text-black group-hover:bg-white group-hover:border-white transition-all" aria-hidden="true">
                      <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </div>
                </div>

                {/* Subdued Footer for Closed Tracks */}
                <div className="pt-3.5 border-t border-white/10 flex items-center justify-between text-xs text-white/40 font-sans">
                  <span>Looking for EB?</span>
                  <span className="font-mono uppercase tracking-wider text-[10px] text-white/35">
                    EB Applications Closed
                  </span>
                </div>
              </section>
            )}

            {/* 3. AUTHENTICATED PROFILE VIEW */}
            {mode === "profile" && currentUser && (
              <div className="py-2 text-center space-y-4">
                <div className="flex flex-col items-center">
                  {currentUser.photoURL ? (
                    <img
                      src={currentUser.photoURL}
                      alt={currentUser.displayName || "Delegate"}
                      className="w-16 h-16 rounded-full object-cover border-2 border-white/30 shadow-[0_0_20px_rgba(255,255,255,0.15)] mb-3"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-white text-black font-bold text-xl flex items-center justify-center border-2 border-white shadow-[0_0_20px_rgba(255,255,255,0.25)] mb-3 font-sans">
                      {(currentUser.displayName || currentUser.email || "D").slice(0, 1).toUpperCase()}
                    </div>
                  )}
                  <h2 className="font-sans text-xl sm:text-2xl font-bold text-white tracking-tight">
                    Welcome, {currentUser.displayName || "Delegate"}
                  </h2>
                  <p className="text-xs text-white/50 font-mono mt-0.5 truncate max-w-[280px]">
                    {currentUser.email}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#0a0a0a] border border-white/15 text-xs text-white/65 leading-relaxed text-left space-y-1.5 font-sans">
                  <p className="font-semibold text-white">Active Delegate Session</p>
                  <p>
                    Your account is verified! You can now select your official pass or go to your dashboard.
                  </p>
                </div>

                <div className="space-y-2.5 pt-1">
                  {/* Clean Solid White Primary Button */}
                  <button
                    type="button"
                    onClick={completeAuthFlow}
                    className="w-full h-11 flex items-center justify-center rounded-xl bg-white text-black font-semibold text-xs sm:text-sm tracking-tight transition-all hover:bg-zinc-200 active:scale-[0.99] cursor-pointer shadow-[0_0_20px_rgba(255,255,255,0.15)]"
                  >
                    View Official Passes
                  </button>

                  {/* Clean Obsidian Secondary Button */}
                  <Link
                    href="/dashboard"
                    onClick={onClose}
                    className="w-full h-11 flex items-center justify-center rounded-xl border border-white/20 bg-[#0a0a0a] hover:bg-white/10 hover:border-white/40 text-white text-xs sm:text-sm font-medium tracking-tight transition-all"
                  >
                    Open Delegate Dashboard
                  </Link>

                  {/* Minimal Sign Out Link */}
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="w-full text-center py-1.5 text-xs font-medium text-white/45 hover:text-white transition-colors cursor-pointer"
                  >
                    Sign out of session
                  </button>
                </div>
              </div>
            )}

            {/* 4. SIGNUP / SIGNIN / FORGOT VIEW */}
            {mode !== "code" && mode !== "success" && mode !== "pathway" && !(mode === "profile" && currentUser) && (
              <div className="space-y-4">
                {/* Header */}
                <div>
                  <h1 className="font-sans text-2xl sm:text-[26px] font-bold tracking-tight text-white">
                    {mode === "signup" && "Create an account"}
                    {mode === "signin" && "Sign in to account"}
                    {mode === "forgot" && "Recover password"}
                  </h1>
                  
                  {/* Sleek inline mode switcher */}
                  <div className="flex items-center gap-1.5 mt-1 text-xs text-white/55 font-normal font-sans">
                    <span>
                      {mode === "signup" && "Already have an account?"}
                      {mode === "signin" && "New to Resolve MUN?"}
                      {mode === "forgot" && "Remember your password?"}
                    </span>
                    <button
                      type="button"
                      onClick={() => switchMode(mode === "signup" ? "signin" : mode === "signin" ? "signup" : "signin")}
                      className="font-semibold text-white hover:text-zinc-300 transition-colors cursor-pointer underline underline-offset-4"
                    >
                      {mode === "signup" && "Sign in"}
                      {mode === "signin" && "Create account"}
                      {mode === "forgot" && "Back to sign in"}
                    </button>
                  </div>
                </div>

                {/* Instagram / In-App Browser Guidance */}
                {isInAppBrowser && (
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/35 text-amber-100 text-[11px] leading-relaxed space-y-2">
                    <p className="m-0">
                      Opening from Instagram? Google blocks sign-in inside in-app browsers. Either sign up with <strong>Email &amp; Password</strong> below (instant) or tap <strong>••• → Open in Safari / Chrome</strong>.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        try {
                          navigator.clipboard?.writeText(window.location.href);
                          setCopiedPageUrl(true);
                          setTimeout(() => setCopiedPageUrl(false), 2000);
                        } catch (_) {}
                      }}
                      className="px-2.5 py-1 rounded-md border border-amber-300/40 bg-black/50 text-amber-100 text-[10px] font-mono uppercase tracking-wider cursor-pointer hover:bg-amber-400/20 transition-colors"
                    >
                      {copiedPageUrl ? "✓ Link Copied" : "Copy Link"}
                    </button>
                  </div>
                )}

                {/* Google Button (never disabled by checkboxes) */}
                <div>
                  <button
                    type="button"
                    onClick={handleSocialAuth}
                    disabled={socialLoading || loading}
                    className={cn(
                      "w-full h-11 flex items-center justify-center gap-2.5 rounded-xl border border-white/25 bg-[#0a0a0a] hover:bg-white hover:text-black hover:border-white active:scale-[0.99] text-xs sm:text-sm font-semibold text-white transition-all duration-200 shadow-sm cursor-pointer disabled:opacity-60"
                    )}
                  >
                    <GoogleIcon />
                    <span>
                      {socialLoading
                        ? "Connecting to Google..."
                        : mode === "signup"
                        ? "Register with Google"
                        : "Sign in with Google"}
                    </span>
                  </button>
                  {mode === "signup" && (
                    <div
                      className="text-white/50 text-center mt-2 font-sans"
                      style={{ fontSize: "11px", lineHeight: "1.45" }}
                    >
                      By continuing with Google, you agree to our Terms &amp; Conditions and Privacy Policy.
                    </div>
                  )}
                </div>

                {/* Divider */}
                <div className="flex items-center justify-center gap-3">
                  <div className="flex-1 h-px bg-white/15" />
                  <span className="text-[10px] font-mono uppercase tracking-widest text-white/45">
                    or continue with email
                  </span>
                  <div className="flex-1 h-px bg-white/15" />
                </div>

                {/* Alerts */}
                {error && (
                  <div className="p-3 rounded-xl bg-white/[0.05] border border-white/30 text-white text-xs flex items-start gap-2 animate-in fade-in duration-150">
                    <AlertCircle className="w-4 h-4 shrink-0 text-white mt-0.5" />
                    <span className="leading-snug">{error}</span>
                  </div>
                )}
                {success && (
                  <div className="p-3 rounded-xl bg-white/[0.05] border border-white/30 text-white text-xs flex items-start gap-2 animate-in fade-in duration-150">
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-white mt-0.5" />
                    <span className="leading-snug">{success}</span>
                  </div>
                )}

                {/* Form Inputs */}
                <form onSubmit={handleEmailAuth} className="space-y-3">
                  {mode === "signup" && (
                    <div className="grid gap-3 grid-cols-2">
                      <FieldBox
                        label="First Name"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="John"
                      />
                      <FieldBox
                        label="Last Name"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        placeholder="Doe"
                      />
                    </div>
                  )}

                  <FieldBox
                    label="Email Address"
                    value={email}
                    type="email"
                    required
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="delegate@example.com"
                  />

                  {mode !== "forgot" && (
                    <FieldBox
                      label="Password"
                      value={password}
                      type="password"
                      required
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                    />
                  )}

                  {mode === "signin" && (
                    <div className="flex justify-end pt-0.5">
                      <button
                        type="button"
                        onClick={() => switchMode("forgot")}
                        className="text-[11px] text-white/50 hover:text-white transition-colors cursor-pointer underline-offset-4 hover:underline"
                      >
                        Forgot password?
                      </button>
                    </div>
                  )}

                  {/* Dual Mandatory Checkboxes for Registration */}
                  {mode === "signup" && (
                    <div className={cn(
                      "space-y-2 pt-1 p-2.5 rounded-xl transition-colors",
                      error && (!agreeTerms || !agreePrivacy) ? "bg-white/[0.04] border border-white/30" : ""
                    )}>
                      {/* 1. Terms and Conditions */}
                      <CheckboxLine
                        checked={agreeTerms}
                        onChange={(e) => {
                          setAgreeTerms(e.target.checked);
                          if (error) setError("");
                        }}
                      >
                        I agree to the{" "}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            if (typeof window !== "undefined" && window.openTermsModal) {
                              window.openTermsModal("delegate");
                            }
                          }}
                          className="font-medium text-white underline underline-offset-2 hover:text-zinc-300 cursor-pointer bg-transparent border-none p-0 inline"
                        >
                          Terms &amp; Conditions
                        </button>
                        <span className="text-white font-bold ml-1" title="Compulsory">*</span>
                      </CheckboxLine>

                      {/* 2. Privacy Policy */}
                      <CheckboxLine
                        checked={agreePrivacy}
                        onChange={(e) => {
                          setAgreePrivacy(e.target.checked);
                          if (error) setError("");
                        }}
                      >
                        I agree to the{" "}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            if (typeof window !== "undefined" && window.openTermsModal) {
                              window.openTermsModal("privacy");
                            }
                          }}
                          className="font-medium text-white underline underline-offset-2 hover:text-zinc-300 cursor-pointer bg-transparent border-none p-0 inline"
                        >
                          Privacy Policy
                        </button>
                        <span className="text-white font-bold ml-1" title="Compulsory">*</span>
                      </CheckboxLine>

                      {/* 3. Optional Updates */}
                      <CheckboxLine
                        checked={receiveUpdates}
                        onChange={(e) => setReceiveUpdates(e.target.checked)}
                      >
                        Receive committee updates &amp; conference announcements
                      </CheckboxLine>
                    </div>
                  )}

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={loading || socialLoading}
                    className="mt-3 flex h-11 w-full items-center justify-center rounded-xl bg-white border border-white text-xs sm:text-sm font-bold text-black transition-all duration-200 hover:bg-zinc-200 active:scale-[0.99] cursor-pointer shadow-[0_0_24px_rgba(255,255,255,0.2)] disabled:opacity-60"
                  >
                    {loading ? (
                      <Loader2 className="w-4 h-4 animate-spin text-black" />
                    ) : (
                      <span>
                        {mode === "signup" && "Submit & Register"}
                        {mode === "signin" && "Sign In"}
                        {mode === "forgot" && "Send Reset Link"}
                      </span>
                    )}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>

        {/* ── RIGHT COLUMN: SHADER & BRAND VISUAL ── */}
        <div className="relative hidden md:flex min-h-[450px] overflow-hidden rounded-xl bg-black p-6 xl:p-7 text-white flex-col justify-between m-2 border border-white/15 select-none">
          {/* GrainGradient Background (Desktop only) */}
          {!isMobile && shaderMounted ? (
            <GrainGradient
              speed={0.9}
              scale={1}
              rotation={0}
              offsetX={0}
              offsetY={0}
              softness={0.5}
              intensity={0.45}
              noise={0.25}
              shape="corners"
              frame={2854.5}
              colors={["#FFFFFF", "#A1A1AA", "#27272A", "#000000"]}
              colorBack="#00000000"
              className="absolute inset-0 bg-black pointer-events-none"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-zinc-900 via-zinc-950 to-black" />
          )}

          {/* Top Info */}
          <div className="relative z-10 flex items-center justify-start">
            <span className="text-[10px] sm:text-[11px] font-mono tracking-[0.22em] text-white/70 font-semibold uppercase">
              EDITION 2026
            </span>
          </div>

          {/* Headline & Copy */}
          <div className="relative z-10 py-5 my-auto">
            <h2 className="max-w-[300px] text-2xl sm:text-[30px] font-bold tracking-[-0.04em] text-white leading-[1.05] font-sans">
              Resolve.
              <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-white via-zinc-300 to-zinc-500">
                Reform.
              </span>
              <br />
              Reconcile.
            </h2>
            <p className="mt-3 max-w-[270px] text-xs text-white/70 leading-relaxed font-sans">
              Hyderabad&apos;s premier conference. Multilateral debate, crisis diplomacy, and strategic consensus across 7 dynamic committees.
            </p>
          </div>

          {/* Bottom Accent Line */}
          <div className="relative z-10 h-0.5 w-8 bg-gradient-to-r from-white to-zinc-500 rounded-full opacity-80" />
        </div>
      </div>
    </div>
  );
}

function FieldBox({
  label,
  value,
  onChange,
  type = "text",
  required = false,
  placeholder,
  className,
}) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === "password";
  const effectiveType = isPassword && showPassword ? "text" : type;

  return (
    <div className={cn("flex flex-col gap-1.5 text-left", className)}>
      <label className="text-[11px] sm:text-xs font-medium text-white/80 font-sans tracking-wide">
        {label}
        {required && <span className="text-white ml-0.5">*</span>}
      </label>
      <div className="relative">
        <input
          type={effectiveType}
          value={value}
          onChange={onChange}
          required={required}
          placeholder={placeholder}
          className="h-10.5 sm:h-11 w-full rounded-xl border border-white/20 bg-[#0a0a0a] px-3.5 text-xs sm:text-sm text-white placeholder-white/30 transition-all duration-200 hover:border-white/40 focus:border-white focus:bg-[#121212] focus:outline-none focus:ring-1 focus:ring-white/30 font-sans shadow-[inset_0_1px_2px_rgba(0,0,0,0.6)]"
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-white/45 hover:text-white transition-colors cursor-pointer"
            tabIndex={-1}
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          </button>
        )}
      </div>
    </div>
  );
}

function CheckboxLine({ checked, onChange, children }) {
  return (
    <label className="flex items-start gap-2 cursor-pointer select-none group text-left">
      <div className="relative flex items-center justify-center mt-0.5">
        <input
          type="checkbox"
          checked={checked}
          onChange={onChange}
          className="peer sr-only"
        />
        <div className="w-3.5 h-3.5 rounded border border-white/35 bg-white/5 transition-all peer-checked:bg-white peer-checked:border-white peer-focus-visible:ring-2 peer-focus-visible:ring-white/50 group-hover:border-white/60" />
        <svg
          className="absolute w-2.5 h-2.5 text-black opacity-0 peer-checked:opacity-100 transition-opacity pointer-events-none"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </div>
      <span className="text-[11px] text-white/60 leading-tight group-hover:text-white/85 transition-colors font-sans">
        {children}
      </span>
    </label>
  );
}

function GoogleIcon() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <clipPath id="googleGClip">
          <path d="M23.52 12.27c0-.85-.08-1.68-.22-2.47H12v4.68h6.46c-.28 1.5-1.12 2.77-2.39 3.62v3.01h3.87c2.26-2.08 3.58-5.15 3.58-8.84zM12 24c3.24 0 5.96-1.07 7.94-2.9l-3.87-3.01c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.1C3.25 21.31 7.31 24 12 24zM5.27 14.28A7.22 7.22 0 0 1 4.9 12c0-.79.14-1.56.37-2.28v-3.1H1.27A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.27 5.38l4-3.1zM12 4.75c1.76 0 3.34.61 4.59 1.79l3.44-3.44C17.95 1.19 15.23 0 12 0 7.31 0 3.25 2.69 1.27 6.62l4 3.1C6.22 6.86 8.87 4.75 12 4.75z" />
        </clipPath>
        <radialGradient id="gGradRed" cx="55%" cy="10%" r="60%">
          <stop offset="0%" stopColor="#EA4335" />
          <stop offset="65%" stopColor="#EA4335" />
          <stop offset="100%" stopColor="#EA4335" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="gGradYellow" cx="10%" cy="48%" r="55%">
          <stop offset="0%" stopColor="#FBBC05" />
          <stop offset="65%" stopColor="#FBBC05" />
          <stop offset="100%" stopColor="#FBBC05" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="gGradGreen" cx="45%" cy="92%" r="60%">
          <stop offset="0%" stopColor="#34A853" />
          <stop offset="65%" stopColor="#34A853" />
          <stop offset="100%" stopColor="#34A853" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="gGradBlue" cx="88%" cy="62%" r="62%">
          <stop offset="0%" stopColor="#4285F4" />
          <stop offset="68%" stopColor="#4285F4" />
          <stop offset="100%" stopColor="#4285F4" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g clipPath="url(#googleGClip)">
        <rect width="24" height="24" fill="#34A853" />
        <rect width="24" height="24" fill="url(#gGradRed)" />
        <rect width="24" height="24" fill="url(#gGradYellow)" />
        <rect width="24" height="24" fill="url(#gGradGreen)" />
        <rect width="24" height="24" fill="url(#gGradBlue)" />
      </g>
    </svg>
  );
}
