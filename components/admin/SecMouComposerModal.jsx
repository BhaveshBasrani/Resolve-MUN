"use client";

import React, { useEffect, useRef, useState } from "react";
import { X, Send, Bold, Italic, Underline, List, Image as ImageIcon, Check, Users } from "lucide-react";

const DEFAULT_MOU_HTML = `Dear {{name}},<br><br>
Congratulations on your official appointment as <b>{{role}}</b> for <b>Resolve MUN 2.0</b> (26–27 December 2026 at Northfield International School, Kompally, Hyderabad).<br><br>
Please find your Secretariat Memorandum of Understanding (MOU) terms below. Reply to this email with <b>"I Agree"</b> along with your full name to confirm acceptance of your Secretariat responsibilities and confidentiality obligations.<br><br>
Warm regards,`;

export default function SecMouComposerModal({
  open,
  onClose,
  secretariatRoster = [],
  initialRecipients = null,
  onNotify,
}) {
  const editorRef = useRef(null);
  const [selectedEmails, setSelectedEmails] = useState([]);
  const [customEmailInput, setCustomEmailInput] = useState("");
  const [subject, setSubject] = useState("Resolve MUN 2.0 — Secretariat MOU & Official Appointment ({{role}})");
  const [includeSignature, setIncludeSignature] = useState(true);
  const [sigName, setSigName] = useState("Niveditt Basrani");
  const [sigTitle, setSigTitle] = useState("Co-Founder · Resolve MUN");
  const [sigPhone, setSigPhone] = useState("+91 92121 07797");
  const [sending, setSending] = useState(false);
  const [resultMsg, setResultMsg] = useState("");

  const validRoster = secretariatRoster.filter((m) => m && m.email && String(m.email).includes("@"));

  useEffect(() => {
    if (!open) return;
    setResultMsg("");
    if (Array.isArray(initialRecipients) && initialRecipients.length > 0) {
      setSelectedEmails(initialRecipients.map((r) => String(r.email || r).trim().toLowerCase()));
    } else {
      setSelectedEmails(
        secretariatRoster
          .filter((m) => m && m.email && String(m.email).includes("@"))
          .map((m) => String(m.email).trim().toLowerCase())
      );
    }
    const timer = setTimeout(() => {
      if (editorRef.current && !editorRef.current.innerHTML.trim()) {
        editorRef.current.innerHTML = DEFAULT_MOU_HTML;
      }
    }, 30);
    return () => clearTimeout(timer);
  }, [open, initialRecipients, secretariatRoster]);

  if (!open) return null;

  const toggleEmail = (em) => {
    const clean = em.trim().toLowerCase();
    setSelectedEmails((prev) =>
      prev.includes(clean) ? prev.filter((x) => x !== clean) : [...prev, clean]
    );
  };

  const execFmt = (cmd, val = null) => {
    editorRef.current?.focus();
    try {
      document.execCommand(cmd, false, val);
    } catch (_) {}
  };

  const insertToken = (token) => {
    editorRef.current?.focus();
    try {
      document.execCommand("insertText", false, token);
    } catch (_) {}
  };

  const handleInsertImage = () => {
    const url = window.prompt("Paste public image URL (https://...) to embed inside the email:");
    if (!url || !url.trim().startsWith("http")) return;
    editorRef.current?.focus();
    try {
      document.execCommand(
        "insertHTML",
        false,
        `<div style="margin:12px 0;"><img src="${url.trim()}" alt="Resolve MUN" style="max-width:100%;height:auto;border-radius:4px;" /></div>`
      );
    } catch (_) {}
  };

  const handleSendMou = async () => {
    const bodyHtml = editorRef.current?.innerHTML || "";
    const bodyText = editorRef.current?.innerText || "";
    if (!subject.trim()) {
      setResultMsg("Please enter an email subject.");
      return;
    }
    if (!bodyText.trim()) {
      setResultMsg("Please write or paste your MOU message.");
      return;
    }
    if (selectedEmails.length === 0) {
      setResultMsg("Please select at least one Secretariat recipient.");
      return;
    }

    const recipients = selectedEmails.map((em) => {
      const match = validRoster.find((m) => String(m.email).trim().toLowerCase() === em);
      return {
        email: em,
        name: match?.fullName || em.split("@")[0],
        role: match?.allottedRole || "Secretariat Member",
      };
    });

    if (!window.confirm(`Send this MOU individually to ${recipients.length} Secretariat member(s)?`)) {
      return;
    }

    setSending(true);
    setResultMsg("");
    try {
      const res = await fetch("/api/admin/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ADMIN_SEND_SEC_MOU",
          recipients,
          subject: subject.trim(),
          bodyHtml,
          bodyText,
          includeSignature,
          signature: {
            name: sigName.trim() || "Niveditt Basrani",
            title: sigTitle.trim() || "Co-Founder · Resolve MUN",
            phone: sigPhone.trim() || "+91 92121 07797",
          },
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.status === "error") {
        setResultMsg(json.message || "Failed to send MOU emails.");
      } else {
        const summary = `Sent individually to ${json.sentCount}/${recipients.length} Secretariat member(s)${
          json.failedCount ? ` (${json.failedCount} failed)` : ""
        }.`;
        setResultMsg(summary);
        onNotify?.(summary);
      }
    } catch (_) {
      setResultMsg("Network error while dispatching MOU emails.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[92vh] rounded-xl border border-[#2a2a30] bg-[#0b0b0f] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Scoped styles so the white compose paper has a dark I-beam cursor, dark caret, and crisp blue selection */}
        <style>{`
          .sec-mou-paper {
            color-scheme: light;
          }
          .sec-mou-editor {
            cursor: text !important;
            caret-color: #111827 !important;
          }
          .sec-mou-paper ::selection {
            background: #bfdbfe !important;
            color: #111827 !important;
            text-shadow: none !important;
          }
          .sec-mou-paper ::-moz-selection {
            background: #bfdbfe !important;
            color: #111827 !important;
            text-shadow: none !important;
          }
        `}</style>

        {/* Gmail-style Top Header Bar */}
        <div className="flex items-center justify-between px-4 py-3 bg-[#141419] border-b border-[#24242b]">
          <span className="text-xs font-semibold text-white tracking-tight">
            New Message — Secretariat MOU
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close composer"
            className="h-7 w-7 rounded-md text-zinc-400 hover:text-white hover:bg-zinc-800 flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Compose Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
          {/* Recipients Selector */}
          <div className="space-y-2 border-b border-[#1f1f25] pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5" />
                To ({selectedEmails.length} selected — sent individually)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedEmails(validRoster.map((m) => String(m.email).trim().toLowerCase()))}
                  className="text-[11px] text-zinc-300 hover:text-white underline cursor-pointer"
                >
                  Select All ({validRoster.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedEmails([])}
                  className="text-[11px] text-zinc-500 hover:text-white underline cursor-pointer"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
              {validRoster.map((m) => {
                const em = String(m.email).trim().toLowerCase();
                const isSel = selectedEmails.includes(em);
                return (
                  <button
                    key={em}
                    type="button"
                    onClick={() => toggleEmail(em)}
                    className={`px-2 py-1 rounded-md text-[11px] font-mono border transition-colors cursor-pointer inline-flex items-center gap-1 ${
                      isSel
                        ? "bg-zinc-800 text-white border-zinc-500 hover:bg-zinc-700 font-semibold"
                        : "bg-[#0e0e13] text-zinc-400 border-[#26262c] hover:bg-zinc-900 hover:text-zinc-200 hover:border-zinc-600"
                    }`}
                  >
                    {isSel && <Check className="h-3 w-3 text-emerald-400" />}
                    <span>{m.fullName || em}</span>
                  </button>
                );
              })}
              {selectedEmails
                .filter((em) => !validRoster.some((m) => String(m.email).trim().toLowerCase() === em))
                .map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => toggleEmail(em)}
                    title="Click to remove"
                    className="px-2 py-1 rounded-md text-[11px] font-mono border bg-zinc-800 text-white border-zinc-500 hover:bg-zinc-700 font-semibold cursor-pointer inline-flex items-center gap-1 transition-colors"
                  >
                    <Check className="h-3 w-3 text-emerald-400" />
                    <span>{em}</span>
                    <X className="h-3 w-3 text-zinc-400 ml-0.5" />
                  </button>
                ))}
            </div>

            <div className="flex items-center gap-2">
              <input
                type="email"
                value={customEmailInput}
                onChange={(e) => setCustomEmailInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && customEmailInput.includes("@")) {
                    e.preventDefault();
                    const clean = customEmailInput.trim().toLowerCase();
                    if (!selectedEmails.includes(clean)) setSelectedEmails((p) => [...p, clean]);
                    setCustomEmailInput("");
                  }
                }}
                placeholder="Add another email address and press Enter..."
                className="flex-1 h-8 px-2.5 rounded-md bg-black border border-[#24242b] text-xs text-white placeholder:text-zinc-600 focus:border-white focus:outline-none"
              />
            </div>
          </div>

          {/* Subject Line */}
          <div className="flex items-center gap-2 border-b border-[#1f1f25] pb-2.5">
            <span className="text-xs font-mono text-zinc-500 shrink-0">Subject:</span>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Email subject (supports {{name}} and {{role}})"
              className="flex-1 bg-transparent text-sm text-white font-medium focus:outline-none"
            />
          </div>

          {/* Formatting & Copy/Paste Toolbar */}
          <div className="flex flex-wrap items-center gap-1.5 bg-[#121217] border border-[#222229] rounded-md px-2 py-1.5">
            <button type="button" onClick={() => execFmt("bold")} title="Bold" className="h-7 w-7 rounded bg-transparent hover:bg-zinc-800 text-zinc-300 hover:text-white flex items-center justify-center cursor-pointer transition-colors">
              <Bold className="h-3.5 w-3.5" />
            </button>
            <button type="button" onClick={() => execFmt("italic")} title="Italic" className="h-7 w-7 rounded bg-transparent hover:bg-zinc-800 text-zinc-300 hover:text-white flex items-center justify-center cursor-pointer transition-colors">
              <Italic className="h-3.5 w-3.5" />
            </button>
            <button type="button" onClick={() => execFmt("underline")} title="Underline" className="h-7 w-7 rounded bg-transparent hover:bg-zinc-800 text-zinc-300 hover:text-white flex items-center justify-center cursor-pointer transition-colors">
              <Underline className="h-3.5 w-3.5" />
            </button>
            <button type="button" onClick={() => execFmt("insertUnorderedList")} title="Bullet List" className="h-7 w-7 rounded bg-transparent hover:bg-zinc-800 text-zinc-300 hover:text-white flex items-center justify-center cursor-pointer transition-colors">
              <List className="h-3.5 w-3.5" />
            </button>
            <button type="button" onClick={handleInsertImage} title="Embed Image URL" className="h-7 px-2 rounded bg-transparent hover:bg-zinc-800 text-[11px] font-mono text-zinc-300 hover:text-white inline-flex items-center gap-1 cursor-pointer transition-colors">
              <ImageIcon className="h-3.5 w-3.5" />
              Image
            </button>
            <span className="h-4 w-px bg-[#2a2a30] mx-1" />
            <button type="button" onClick={() => insertToken("{{name}}")} className="h-7 px-2 rounded bg-zinc-900 border border-zinc-700/80 hover:bg-zinc-800 hover:border-zinc-500 text-[11px] font-mono text-zinc-200 hover:text-white cursor-pointer transition-colors">
              + &#123;&#123;name&#125;&#125;
            </button>
            <button type="button" onClick={() => insertToken("{{role}}")} className="h-7 px-2 rounded bg-zinc-900 border border-zinc-700/80 hover:bg-zinc-800 hover:border-zinc-500 text-[11px] font-mono text-zinc-200 hover:text-white cursor-pointer transition-colors">
              + &#123;&#123;role&#125;&#125;
            </button>
            <span className="ml-auto text-[10px] font-mono text-zinc-500 hidden sm:inline">
              Paste formatted text / links / images directly
            </span>
          </div>

          {/* Gmail-Style White Paper Compose Surface */}
          <div className="sec-mou-paper rounded-lg border border-[#2a2a30] bg-white text-[#222222] p-4 sm:p-5 space-y-5">
            <div
              ref={editorRef}
              contentEditable
              suppressContentEditableWarning
              className="sec-mou-editor min-h-[170px] text-[14px] leading-relaxed text-[#222222] focus:outline-none [&_a]:text-blue-600 [&_a]:underline [&_ul]:list-disc [&_ul]:pl-5 [&_img]:max-w-full [&_img]:h-auto [&_table]:max-w-full"
              style={{ fontFamily: "Arial, Helvetica, sans-serif" }}
            />

            {/* Signature Toggle & Live Exact Preview */}
            <div className="border-t border-zinc-200 pt-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeSignature}
                    onChange={(e) => setIncludeSignature(e.target.checked)}
                    className="accent-black"
                  />
                  Include Official Signature, Banner &amp; Confidentiality Notice
                </label>
                {includeSignature && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <input
                      type="text"
                      value={sigName}
                      onChange={(e) => setSigName(e.target.value)}
                      className="h-7 px-2 rounded border border-zinc-300 text-[11px] text-zinc-900 bg-zinc-50 w-32"
                      placeholder="Name"
                    />
                    <input
                      type="text"
                      value={sigTitle}
                      onChange={(e) => setSigTitle(e.target.value)}
                      className="h-7 px-2 rounded border border-zinc-300 text-[11px] text-zinc-900 bg-zinc-50 w-40"
                      placeholder="Role"
                    />
                    <input
                      type="text"
                      value={sigPhone}
                      onChange={(e) => setSigPhone(e.target.value)}
                      className="h-7 px-2 rounded border border-zinc-300 text-[11px] text-zinc-900 bg-zinc-50 w-32"
                      placeholder="Phone"
                    />
                  </div>
                )}
              </div>

              {includeSignature && (
                <div style={{ fontFamily: "Arial, Helvetica, sans-serif", maxWidth: "560px" }}>
                  <div style={{ fontSize: "17px", fontWeight: 700, color: "#111827", lineHeight: 1.3 }}>{sigName}</div>
                  <div style={{ fontSize: "13px", color: "#4b5563", marginTop: "2px" }}>{sigTitle}</div>
                  <div style={{ fontSize: "13px", color: "#4b5563", marginTop: "4px" }}>{sigPhone}</div>
                  <img
                    src="/images/email-signature-banner.jpg"
                    alt="Resolve MUN — Resolve Reform Reconcile"
                    style={{ width: "100%", maxWidth: "520px", height: "auto", display: "block", marginTop: "12px", borderRadius: "2px" }}
                  />
                  <div
                    style={{
                      marginTop: "10px",
                      padding: "12px 14px",
                      backgroundColor: "#f3f4f6",
                      color: "#4b5563",
                      fontSize: "11px",
                      lineHeight: 1.5,
                    }}
                  >
                    <div style={{ fontWeight: 700, color: "#374151", marginBottom: "4px", letterSpacing: "0.02em" }}>
                      CONFIDENTIALITY NOTICE
                    </div>
                    This email and any attachments are intended solely for the designated recipient and may contain confidential, proprietary or legally privileged information. If you received this message in error, any review, use, copying, forwarding, disclosure, distribution or reliance on its contents is strictly prohibited. Notify the sender immediately by reply email, then permanently delete the original message and all attachments and destroy any printed copies. Any applicable confidentiality protections and legal privileges are expressly reserved.
                  </div>
                </div>
              )}
            </div>
          </div>

          {resultMsg && (
            <div className="px-3 py-2 rounded-md border border-emerald-500/35 bg-emerald-500/10 text-xs text-emerald-300">
              {resultMsg}
            </div>
          )}
        </div>

        {/* Bottom Send Bar */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 bg-[#141419] border-t border-[#24242b]">
          <span className="text-[11px] font-mono text-zinc-500">
            From: no-reply@resolvemun.in · Sent individually
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-3.5 rounded-md border border-[#2a2a30] bg-zinc-900 text-xs text-zinc-300 hover:bg-zinc-800 hover:text-white cursor-pointer transition-colors"
            >
              Close
            </button>
            <button
              type="button"
              disabled={sending || selectedEmails.length === 0}
              onClick={handleSendMou}
              className="h-9 px-5 rounded-md bg-white text-black hover:bg-zinc-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{sending ? "Sending Individually..." : `Send MOU (${selectedEmails.length})`}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
