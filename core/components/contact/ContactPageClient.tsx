"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  BadgeCheck,
  CheckCircle2,
  ChevronRight,
  Github,
  Loader2,
  Mail,
  MessageSquareText,
  Send,
  ShieldCheck,
  Twitter,
  UserRound
} from "lucide-react";

type ContactMode = "identified" | "anonymous";

type NoticeState =
  | {
      kind: "identified";
      title: string;
      message: string;
    }
  | {
      kind: "anonymous";
      title: string;
      message: string;
    };

const fieldClassName =
  "w-full rounded-lg border border-white/10 bg-[#18191c] px-3.5 py-2.5 text-sm text-[#eceef2] placeholder:text-white/35 outline-none transition focus:border-white/25";

export default function ContactPageClient() {
  const [mode, setMode] = useState<ContactMode>("identified");
  const [handle, setHandle] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState<NoticeState | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!message.trim()) {
      setError("Please enter a message before sending.");
      return;
    }

    if (mode === "identified" && !handle.trim()) {
      setError("Your Twitter/GitHub handle is required for identified messages.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          message: message.trim(),
          mode,
          social_handle: handle.trim() || undefined,
          email: email.trim() || undefined
        })
      });

      const payload = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(payload?.error || "Something went wrong while sending your message.");
      }

      setMessage("");
      setHandle("");
      setEmail("");

      if (mode === "identified") {
        setNotice({
          kind: "identified",
          title: "Message sent",
          message: "We'll reply to your handle/email privately ✅"
        });
      } else {
        setNotice({
          kind: "anonymous",
          title: "Message received",
          message: "✅ Message received! Check General Queries page by Sunday for your answer."
        });
      }
    } catch (submitError: any) {
      setError(submitError?.message || "Unable to send your message right now.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-10">
      {/* Simple Editorial Header */}
      <section className="space-y-3 pt-4">
        <p className="text-xs font-medium uppercase tracking-[0.22em] text-sky-300/80">Support &amp; Community</p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#eceef2] md:text-4xl">
          Contact Dinesh
        </h1>
        <p className="max-w-2xl text-[15px] leading-7 text-[#c2c6d0]">
          Reach out with a verified profile or stay anonymous. Identified messages get a private reply, while anonymous queries are answered publicly on General Queries.
        </p>

        <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-white/50">
          <span className="inline-flex items-center gap-2 text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            No account required
          </span>
          <span>·</span>
          <span>Typical response: 24–48 hours</span>
        </div>
      </section>

      {/* Clean Flat Two-Column Contact Form */}
      <section className="grid gap-8 border-t border-white/10 pt-8 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="space-y-5">
          <div className="space-y-2">
            <h2 className="font-display text-xl font-bold text-[#eceef2]">Get In Touch</h2>
            <p className="max-w-md text-sm leading-6 text-[#c2c6d0]">
              Choose how you want to reach out — private reply or public community answer.
            </p>
          </div>

          <div className="grid gap-2.5">
            <ModeButton
              active={mode === "identified"}
              title="With Details"
              description="Use your handle or email for a private response."
              onClick={() => setMode("identified")}
            />
            <ModeButton
              active={mode === "anonymous"}
              title="Stay Anonymous"
              description="Send a question without sharing your identity."
              onClick={() => setMode("anonymous")}
            />
          </div>
        </div>

        <div>
          <form className="space-y-4" onSubmit={handleSubmit}>
            {mode === "identified" ? (
              <>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-white/80" htmlFor="handle">
                    Your Twitter/GitHub handle
                  </label>
                  <input
                    id="handle"
                    type="text"
                    required
                    value={handle}
                    onChange={(event) => setHandle(event.target.value)}
                    placeholder="@TheCloudRain_ or github.com/dineshwev"
                    className={fieldClassName}
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-white/80" htmlFor="email">
                    Your Email
                  </label>
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    className={fieldClassName}
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-white/80" htmlFor="message">
                    Your message
                  </label>
                  <textarea
                    id="message"
                    required
                    rows={6}
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                    placeholder="Tell us what you need help with..."
                    className={`${fieldClassName} resize-none`}
                  />
                </div>

                <SubmitButton loading={loading} label="Send Message" icon={Send} />
              </>
            ) : (
              <>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-white/80" htmlFor="anonymous-message">
                    Your message
                  </label>
                  <textarea
                    id="anonymous-message"
                    required
                    rows={8}
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                    placeholder="Share your question anonymously..."
                    className={`${fieldClassName} resize-none`}
                  />
                </div>

                <SubmitButton loading={loading} label="Send Anonymously" icon={Mail} />
              </>
            )}

            {error ? (
              <div className="rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                {error}
              </div>
            ) : null}

            {mode === "identified" && notice?.kind === "identified" ? (
              <div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-100">
                {notice.message}
              </div>
            ) : null}
          </form>
        </div>
      </section>

      <section className="border-t border-white/10 pt-6">
        <p className="max-w-3xl text-sm leading-7 text-white/55">
          Anonymous queries are answered publicly on our General Queries page to help the community. Identified messages receive private responses. For faster replies, include the exact page URL or tool name.
        </p>
      </section>

      <AnimatePresence>
        {mode === "anonymous" && notice?.kind === "anonymous" ? (
          <motion.div
            className="fixed inset-x-4 bottom-5 z-50 mx-auto max-w-md rounded-[1.5rem] border border-white/10 bg-[#090909]/95 p-4 shadow-2xl shadow-black/50 backdrop-blur-xl md:inset-x-auto md:right-6"
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
          >
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-400/15 text-emerald-300">
                <CheckCircle2 className="h-5 w-5" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-white">{notice.title}</div>
                <p className="mt-1 text-sm leading-6 text-white/65">{notice.message}</p>

                <Link
                  href="/general-queries"
                  className="mt-4 inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.05] px-4 py-2 text-sm text-white transition hover:border-white/20 hover:bg-white/[0.08]"
                >
                  View General Queries
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function ModeButton({
  active,
  title,
  description,
  onClick
}: {
  active: boolean;
  title: string;
  description: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`text-left rounded-lg border px-4 py-3 transition ${
        active
          ? "border-sky-400/40 bg-[#18191c]"
          : "border-white/10 bg-transparent hover:border-white/20"
      }`}
    >
      <div className="text-sm font-medium text-[#eceef2]">{title}</div>
      <div className="mt-0.5 text-xs leading-5 text-white/55">{description}</div>
    </button>
  );
}

function SubmitButton({
  loading,
  label,
  icon: Icon
}: {
  loading: boolean;
  label: string;
  icon: typeof Send;
}) {
  return (
    <button
      type="submit"
      disabled={loading}
      className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-sky-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-sky-300 disabled:cursor-not-allowed disabled:opacity-70"
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Icon className="h-4 w-4" />}
      {label}
    </button>
  );
}
