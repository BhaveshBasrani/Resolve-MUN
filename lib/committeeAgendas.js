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
    tone: "dark",
    art: "ember",
    seed: 606,
  },
  {
    id: "ifi",
    key: "IFI",
    label: "IFI",
    fullName: "Indian Film Industry",
    agenda:
      "Deliberation on the commercialization of Indian cinema, with special emphasis on fabricated box-office collections, paid film reviews, manipulative PR strategies, and the commodification and objectification of women in cinema.",
    videoUrl: "https://rlmjuuaayyffyilesfka.supabase.co/storage/v1/object/public/resolve-uploads/agenda-videos/ifi.mp4",
    tone: "dark",
    art: "verdant",
    seed: 707,
  },
  {
    id: "ip",
    key: "IP",
    label: "IP",
    fullName: "International Press",
    agenda:
      "Accredited Journalism, Investigative Press Releases & Live Photojournalism across all Resolve MUN 2.0 committees.",
    videoUrl: null,
    tone: "dark",
    art: "dusk",
    seed: 505,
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
  if (norm.includes("ifi") || norm.includes("film")) return COMMITTEE_AGENDAS.find((c) => c.id === "ifi");
  if (norm === "ip" || norm.includes("press")) return COMMITTEE_AGENDAS.find((c) => c.id === "ip");
  return null;
}
