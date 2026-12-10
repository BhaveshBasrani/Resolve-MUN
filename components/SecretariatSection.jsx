"use client";

import React, { useEffect, useMemo, useState } from "react";
import TeamLanyardRail from "./ui/team-lanyard-rail";

const BASE_MEMBERS = [
  {
    id: "cofounder-abhilash",
    name: "Abhilash Vijayakumar",
    role: "Co-Founder",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/abhilashvijayakumar-co-founder.jpg",
    bio: "Co-Founder of Resolve MUN 2.0, driving institutional vision, high-stakes diplomacy, and youth leadership.",
    tags: ["Co-Founder", "Edition 2.0"],
    tone: 1,
  },
  {
    id: "cofounder-poorvika",
    name: "Poorvika Setti",
    role: "Co-Founder",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/poorvika-setti-co-founder.jpg",
    bio: "Co-Founder of Resolve MUN 2.0, overseeing strategic direction, secretariat excellence, and delegate experience.",
    tags: ["Co-Founder", "Edition 2.0"],
    tone: 2,
  },
  {
    id: "dsg-chaitra",
    name: "Chaitra Tumunuri",
    role: "Deputy Secretary General",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/chaitra-tumunuri-deputy-secretary-general.jpg",
    bio: "Overseeing conference operations, substantive debate frameworks, and procedural excellence.",
    tags: ["High Command", "Substantive"],
    tone: 3,
  },
  {
    id: "dg-abhignya",
    name: "Gadhiraju Abhignya",
    role: "Director General",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/gadhiraju-abhignya-director-general.jpg",
    bio: "Head of internal operations, delegate services, and conference administration.",
    tags: ["High Command", "Operations"],
    tone: 4,
  },
  {
    id: "cda-saanvi",
    name: "Saanvi Choudhury",
    role: "Chargé d'Affaires",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/saanvichoudhury-chargedaffairs.jpg",
    bio: "Leading diplomatic protocol, inter-departmental coordination, and secretariat standards.",
    tags: ["High Command", "Protocol"],
    tone: 5,
  },
  {
    id: "chief-advisor-abhik",
    name: "Abhik Kumar",
    role: "Chief Advisor",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/abhik-kumar-chief-advisor.jpg",
    bio: "Guiding conference vision, policy oversight, and strategic institutional excellence.",
    tags: ["Advisory", "Strategy"],
    tone: 1,
  },
  {
    id: "special-advisor-aarav",
    name: "Aarav Tiwari",
    role: "Special Advisor",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/aarav-tiwari-special-advisor.jpg",
    bio: "Counseling the Secretariat on committee dynamics, debate rigor, and high-level strategy.",
    tags: ["Advisory", "Diplomacy"],
    tone: 2,
  },
  {
    id: "coo-nipun",
    name: "M. Nipun Reddy",
    role: "Chief of Operations",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/m-nipun-reddy-cheifofoperationa.png",
    bio: "Directing end-to-end conference execution, venue workflows, and operational readiness.",
    tags: ["Operations", "Execution"],
    tone: 3,
  },
  {
    id: "conf-lead-likith",
    name: "Sri Venkata Naga Likith Medisetti",
    role: "Conference Lead",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/sri-venkata-naga-likith-medisetti-conference-lead.jpg",
    bio: "Steering conference coordination, cross-team alignment, and conference-day delivery.",
    tags: ["Conference Lead", "Coordination"],
    tone: 4,
  },
  {
    id: "usg-policy-shresth",
    name: "Shresth Sinha",
    role: "USG Policy",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/shresth-sinha-usg-policy.jpg",
    bio: "Shaping conference policy, procedural integrity, and academic standards across all committees.",
    tags: ["Policy", "Substantive"],
    tone: 5,
  },
  {
    id: "usg-partnerships-havish",
    name: "Puram Hema Havish",
    role: "USG Partnerships and Strategy",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/puramhemahavish-usgpartnerships.jpg",
    bio: "Managing institutional alliances, sponsor partnerships, and school delegations.",
    tags: ["Partnerships", "Sponsorships"],
    tone: 1,
  },
  {
    id: "head-logistics-merlin",
    name: "Merlin Margarete",
    role: "Head of Logistics",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/merlin-margarete-head-of-logistics.jpg",
    bio: "Commanding venue logistics, committee chamber setups, equipment, and on-ground flow.",
    tags: ["Logistics", "Operations"],
    tone: 2,
  },
  {
    id: "oc-head-anshu",
    name: "Anshu Madhav",
    role: "OC Head",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/anshumadhav-ochead.jpg",
    bio: "Leading the Organizing Committee, on-site personnel orchestration, and conference infrastructure.",
    tags: ["OC Head", "Ground Ops"],
    tone: 3,
  },
  {
    id: "oc-head-devansh",
    name: "Devansh Gupta",
    role: "OC Head",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/devansh-gupta-oc-head.jpg",
    bio: "Leading ground logistics, OC coordination, and seamless conference-day execution.",
    tags: ["OC Head", "Ground Ops"],
    tone: 4,
  },
  {
    id: "del-affairs-dhanvi",
    name: "Dhanvi Chowdary",
    role: "Delegate Affairs",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/dhanvi-chowdary-del-affairs.jpg",
    bio: "Overseeing delegate onboarding, allocations, query resolution, and participant support.",
    tags: ["Delegate Affairs", "Support"],
    tone: 5,
  },
  {
    id: "usg-del-affairs-parinitha",
    name: "Parinitha Kadiri",
    role: "USG Delegate Affairs",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/parinitha-kadiri-usg-delegate-affairs.jpg",
    bio: "Managing delegate communications, committee rosters, and diplomatic facilitation.",
    tags: ["Delegate Affairs", "Operations"],
    tone: 1,
  },
  {
    id: "usg-outreach-dhairya",
    name: "Dhairya Agarwal",
    role: "USG Outreach",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/dhairya-agarwal-usg-outreach.jpg",
    bio: "Driving pan-city delegate outreach, school partnerships, and institutional registrations.",
    tags: ["Outreach", "PR"],
    tone: 2,
  },
  {
    id: "usg-outreach-sheldon",
    name: "Sheldon Muthuraj",
    role: "USG Outreach",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/sheldon-muthuraj-usg-outreach.jpg",
    bio: "Expanding youth outreach, regional networks, and institutional delegation participation.",
    tags: ["Outreach", "Networks"],
    tone: 3,
  },
  {
    id: "head-design-ronith",
    name: "Ronith Raj",
    role: "Head of Design",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/ronith-raj-head-of-design.jpg",
    bio: "Crafting the brand identity, visual style, and print deliverables of Resolve MUN 2.0.",
    tags: ["Design", "Branding"],
    tone: 4,
  },
  {
    id: "head-editing-charan",
    name: "Charan Boddupalli",
    role: "Head of Editing",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/charan-boddupalli-editor.jpg",
    bio: "Leading video production, motion graphics, and visual storytelling for Resolve MUN 2.0.",
    tags: ["Editing", "Media"],
    tone: 5,
  },
  {
    id: "usg-cc-himavarshith",
    name: "Hima Varshith",
    role: "USG Content Creation",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/himavarshith-cc.jpg",
    bio: "Curating official conference publications, editorial releases, and media copy for Resolve MUN 2.0.",
    tags: ["Content", "Media"],
    tone: 1,
  },
  {
    id: "usg-cc-abhinaya",
    name: "Abhinaya Reddy",
    role: "USG Content Creation",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/abhinayareddy-usgcontentcreation.jpg",
    bio: "Drafting official press memos, social broadcasts, and delegate briefings.",
    tags: ["Content", "Media"],
    tone: 1,
  },
  {
    id: "usg-cc-kanishka",
    name: "Kanishka Gundi",
    role: "USG Content Creation",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/kanishkagundi-cc.jpg",
    bio: "Directing collaborative writing, communications strategy, and editorial releases.",
    tags: ["Content", "Editorial"],
    tone: 2,
  },
  {
    id: "usg-cc-keerthi",
    name: "Keerthi Nagarajan",
    role: "USG Content Creation",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/keerthi-nagarajan-usg-cc.jpg",
    bio: "Creating official conference copy, committee announcements, and media campaigns.",
    tags: ["Content", "Media"],
    tone: 3,
  },
  {
    id: "usg-marketing-medhansh",
    name: "Medhansh R",
    role: "USG Marketing",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/medhansh-r-usg-of-marketing.jpg",
    bio: "Leading digital campaigns, audience growth, and Resolve MUN 2.0 brand reach.",
    tags: ["Marketing", "Growth"],
    tone: 4,
  },
  {
    id: "usg-marketing-mokshagn",
    name: "Mokshagn Chowdary",
    role: "USG Marketing",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/mokshagnchowdary-usgmarketing.jpg",
    bio: "Spearheading promotional strategy, campus visibility, and delegate engagement.",
    tags: ["Marketing", "Growth"],
    tone: 5,
  },
  {
    id: "usg-marketing-niyati",
    name: "Niyati",
    role: "USG Marketing",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/niyati-usg-marketing.jpg",
    bio: "Driving social media campaigns, outreach creatives, and conference publicity.",
    tags: ["Marketing", "Social"],
    tone: 1,
  },
];

function matchOverrideForMember(memberName, bios) {
  if (!Array.isArray(bios) || bios.length === 0) return null;
  const target = memberName.toLowerCase().trim();
  const targetTokens = target.split(/\s+/).filter((t) => t.length >= 3);
  for (const row of bios) {
    const rName = String(row.fullName || "").toLowerCase().trim();
    const rEmail = String(row.email || "").toLowerCase().trim();
    if (!row.bio && !row.avatarUrl) continue;
    if (rName && (rName === target || rName.includes(target) || target.includes(rName))) {
      return row;
    }
    if (targetTokens.some((tok) => rName.includes(tok) || rEmail.includes(tok))) {
      return row;
    }
  }
  return null;
}

function matchReferralForMember(memberName, topCodes) {
  if (!Array.isArray(topCodes) || topCodes.length === 0) return null;
  const target = memberName.toLowerCase().trim();
  const targetTokens = target.split(/\s+/).filter((t) => t.length >= 3);
  for (const row of topCodes) {
    const rName = String(row.ownerName || "").toLowerCase().trim();
    const rEmail = String(row.ownerEmail || "").toLowerCase().trim();
    if (!row.code) continue;
    if (rName && (rName === target || rName.includes(target) || target.includes(rName))) {
      return row.code;
    }
    if (targetTokens.some((tok) => rName.includes(tok) || rEmail.includes(tok))) {
      return row.code;
    }
  }
  return null;
}

export default function SecretariatSection() {
  const [customBios, setCustomBios] = useState([]);
  const [topCodes, setTopCodes] = useState([]);

  useEffect(() => {
    fetch("/api/referrals?mode=secretariatBios", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        if (j?.success) {
          if (Array.isArray(j.bios)) setCustomBios(j.bios);
          if (Array.isArray(j.topCodes)) setTopCodes(j.topCodes);
        }
      })
      .catch(() => {});
  }, []);

  const members = useMemo(() => {
    return BASE_MEMBERS.map((m) => {
      const override = matchOverrideForMember(m.name, customBios);
      const topCode = matchReferralForMember(m.name, topCodes);
      const qrUrl = topCode
        ? `https://resolvemun.in/register/delegate?ref=${encodeURIComponent(topCode)}`
        : "https://resolvemun.in/register/delegate";
      return {
        ...m,
        bio: override?.bio || m.bio,
        image: override?.avatarUrl || m.image,
        referralCode: topCode || "",
        qrUrl,
      };
    });
  }, [customBios, topCodes]);

  return (
    <section
      id="secretariat"
      className="reveal relative bg-black text-white py-10 sm:py-16 border-t border-white/10 overflow-hidden"
      style={{ backgroundColor: "#000000" }}
    >
      {/* Section Header */}
      <div className="relative z-10 max-w-5xl mx-auto px-6 text-center mb-2">
        <div
          className="section-label"
          style={{ justifyContent: "center", margin: "0 auto 10px auto" }}
        >
          Secretariat
        </div>

        <h2
          className="text-3xl sm:text-5xl font-extrabold uppercase tracking-tight text-white"
          style={{ fontFamily: "'Oswald', sans-serif" }}
        >
          MEET THE TEAM
        </h2>
      </div>

      {/* Interactive Self-Moving Sideways Lanyard Rail (1 Card at a Time on Phones) */}
      <TeamLanyardRail
        items={members}
        caption="Hover any badge to flip & scan their registration QR · Drag or use arrows to slide."
        autoplay={true}
        interval={2600}
        className="!bg-black !text-white"
      />
    </section>
  );
}
