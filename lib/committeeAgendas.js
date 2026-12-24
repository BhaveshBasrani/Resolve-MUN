// Official Resolve MUN 2.0 Committee Agendas & Reveal Videos

export const COMMITTEE_AGENDAS = [
  {
    id: "disec",
    key: "DISEC",
    label: "DISEC",
    fullName: "Disarmament and International Security Committee",
    agenda:
      "Discussion on reducing military budgets amidst the increase in armed conflicts with special emphasis on expenditure transparency and standardized reporting.",
    videoUrl: "https://rlmjuuaayyffyilesfka.supabase.co/storage/v1/object/public/resolve-uploads/agenda-videos/disec.mp4",
    bgUrl: "https://rlmjuuaayyffyilesfka.supabase.co/storage/v1/object/public/resolve-uploads/background-guides/disec.pdf",
    tone: "dark",
    art: "ember",
    seed: 202,
  },
  {
    id: "unhrc",
    key: "UNHRC",
    label: "UNHRC",
    fullName: "United Nations Human Rights Council",
    agenda:
      "Addressing challenges in the implementation of international obligations concerning the prevention of torture in places of detention.",
    videoUrl: "https://rlmjuuaayyffyilesfka.supabase.co/storage/v1/object/public/resolve-uploads/agenda-videos/unhrc.mp4",
    bgUrl: "https://rlmjuuaayyffyilesfka.supabase.co/storage/v1/object/public/resolve-uploads/background-guides/unhrc.pdf",
    tone: "dark",
    art: "glacier",
    seed: 303,
  },
  {
    id: "uncsw",
    key: "UNCSW",
    label: "UNCSW",
    fullName: "United Nations Commission on the Status of Women",
    agenda: "The role of men and boys in achieving gender equality.",
    videoUrl: "https://rlmjuuaayyffyilesfka.supabase.co/storage/v1/object/public/resolve-uploads/agenda-videos/uncsw.mp4",
    bgUrl: "https://rlmjuuaayyffyilesfka.supabase.co/storage/v1/object/public/resolve-uploads/background-guides/uncsw.pdf",
    tone: "dark",
    art: "aurora",
    seed: 101,
  },
  {
    id: "loksabha",
    key: "Lok Sabha",
    label: "Lok Sabha",
    fullName: "Indian Mock Parliament",
    agenda:
      "Operation Sindoor at One: Discussing India's Foreign Policy Alignment, National Security Amidst the Changing Dynamics of Domestic Politics.",
    videoUrl: "https://rlmjuuaayyffyilesfka.supabase.co/storage/v1/object/public/resolve-uploads/agenda-videos/loksabha.mp4",
    bgUrl: "https://rlmjuuaayyffyilesfka.supabase.co/storage/v1/object/public/resolve-uploads/background-guides/loksabha.pdf",
    tone: "dark",
    art: "verdant",
    seed: 404,
  },
  {
    id: "marvel",
    key: "Marvel",
    label: "Marvel",
    fullName: "Crisis Committee",
    agenda: "CLASSIFIED",
    statusNote: "Current Location: Unknown",
    videoUrl: "https://rlmjuuaayyffyilesfka.supabase.co/storage/v1/object/public/resolve-uploads/agenda-videos/marvel.mp4",
    bgUrl: null,
    tone: "dark",
    art: "ember",
    seed: 606,
  },
];

export function getCommitteeAgenda(committeeName) {
  const norm = String(committeeName || "").trim().toLowerCase();
  if (!norm) return null;
  if (norm.includes("disec")) return COMMITTEE_AGENDAS.find((c) => c.id === "disec");
  if (norm.includes("unhrc")) return COMMITTEE_AGENDAS.find((c) => c.id === "unhrc");
  if (norm.includes("uncsw")) return COMMITTEE_AGENDAS.find((c) => c.id === "uncsw");
  if (norm.includes("lok sabha") || norm.includes("loksabha")) return COMMITTEE_AGENDAS.find((c) => c.id === "loksabha");
  if (norm.includes("marvel")) return COMMITTEE_AGENDAS.find((c) => c.id === "marvel");
  return null;
}
