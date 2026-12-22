"use client";

import React, { useEffect, useMemo, useState } from "react";
import TeamLanyardRail from "./ui/team-lanyard-rail";

export const BASE_MEMBERS = [
  {
    id: "cofounder-niveditt",
    name: "Niveditt Basrani",
    email: "soldie1god@gmail.com",
    altEmails: ["bhaveshkumarbasrani@gmail.com"],
    role: "Co-Founder",
    team: "Resolve MUN 2.0",
    image: "https://rlmjuuaayyffyilesfka.supabase.co/storage/v1/object/public/resolve-uploads/secretariat-avatars/soldie1god_1796912128355_1796912128356.jpg",
    bio: "Runs the ops, leads the team, and obsesses over every detail that makes the debate feel real.",
    tags: ["Co-Founder", "Edition 2.0"],
    tone: 1,
  },
  {
    id: "cofounder-abhilash",
    name: "Abhilash Vijayakumar",
    email: "theabhilashvijayakumar@gmail.com",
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
    id: "cofounder-rayon",
    name: "Rayon Raj",
    email: "rayonrajj@gmail.com",
    role: "Co-Founder",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/rayon-raj-co-founder.jpg",
    bio: "Co-Founder of Resolve MUN 2.0, shaping conference vision, executive leadership, and diplomatic excellence.",
    tags: ["Co-Founder", "Edition 2.0"],
    tone: 3,
  },
  {
    id: "cofounder-jayakrishna",
    name: "Jayakrishna Elapanti",
    email: "jelapanti@gmail.com",
    role: "Co-Founder",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/jayakrishna-elapanti-co-founder.jpg",
    bio: "Co-Founder of Resolve MUN 2.0, driving executive strategy, institutional growth, and conference leadership.",
    tags: ["Co-Founder", "Edition 2.0"],
    tone: 4,
  },
  {
    id: "sg-vibhav",
    name: "Vibhav Reddy",
    role: "Secretary General",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/vibhav-reddy-secretary-general.jpg",
    bio: "Secretary General of Resolve MUN 2.0, leading the Secretariat, diplomatic standards, and conference vision.",
    tags: ["Secretary General", "High Command"],
    tone: 4,
  },
  {
    id: "dsg-chaitra",
    name: "Chaitra Tumunuri",
    email: "chaitratumunuri@gmail.com",
    role: "Deputy Secretary General",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/chaitra-tumunuri-deputy-secretary-general.jpg",
    bio: "Overseeing conference operations, substantive debate frameworks, and procedural excellence.",
    tags: ["High Command", "Substantive"],
    tone: 4,
  },
  {
    id: "dg-abhignya",
    name: "Gadhiraju Abhignya",
    role: "Director General",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/gadhiraju-abhignya-director-general.jpg",
    bio: "Head of internal operations, delegate services, and conference administration.",
    tags: ["High Command", "Operations"],
    tone: 5,
  },
  {
    id: "cda-saanvi",
    name: "Saanvi Choudhury",
    email: "saanvichoudhury.sc@gmail.com",
    role: "Chargé d'Affaires",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/saanvichoudhury-chargedaffairs.jpg",
    bio: "Leading diplomatic protocol, inter-departmental coordination, and secretariat standards.",
    tags: ["High Command", "Protocol"],
    tone: 1,
  },
  {
    id: "chief-advisor-abhik",
    name: "Abhik Kumar",
    email: "abhikkumar2605@gmail.com",
    role: "Chief Advisor",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/abhik-kumar-chief-advisor.jpg",
    bio: "Guiding conference vision, policy oversight, and strategic institutional excellence.",
    tags: ["Advisory", "Strategy"],
    tone: 2,
  },
  {
    id: "special-advisor-aarav",
    name: "Aarav Tiwari",
    role: "Special Advisor",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/aarav-tiwari-special-advisor.jpg",
    bio: "Counseling the Secretariat on committee dynamics, debate rigor, and high-level strategy.",
    tags: ["Advisory", "Diplomacy"],
    tone: 3,
  },
  {
    id: "coo-nipun",
    name: "M. Nipun Reddy",
    email: "nipunreddy56@gmail.com",
    role: "Chief of Operations",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/m-nipun-reddy-cheifofoperationa.png",
    bio: "Directing end-to-end conference execution, venue workflows, and operational readiness.",
    tags: ["Operations", "Execution"],
    tone: 4,
  },
  {
    id: "conf-lead-likith",
    name: "Sri Venkata Naga Likith Medisetti",
    email: "likithmedisetti26@gmail.com",
    role: "Conference Lead",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/sri-venkata-naga-likith-medisetti-conference-lead.jpg",
    bio: "Steering conference coordination, cross-team alignment, and conference-day delivery.",
    tags: ["Conference Lead", "Coordination"],
    tone: 5,
  },
  {
    id: "usg-policy-shresth",
    name: "Shresth Sinha",
    email: "shresthsinha08@gmail.com",
    altEmails: ["shresth0810@gmail.com"],
    role: "USG Policy",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/shresth-sinha-usg-policy.jpg",
    bio: "Shaping conference policy, procedural integrity, and academic standards across all committees.",
    tags: ["Policy", "Substantive"],
    tone: 1,
  },
  {
    id: "usg-partnerships-havish",
    name: "Puram Hema Havish",
    email: "hemahavish.puram@gmail.com",
    role: "USG Partnerships and Strategy",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/puramhemahavish-usgpartnerships.jpg",
    bio: "Managing institutional alliances, sponsor partnerships, and school delegations.",
    tags: ["Partnerships", "Sponsorships"],
    tone: 2,
  },
  {
    id: "head-logistics-merlin",
    name: "Merlin Margarete",
    email: "margraetmerlin19@gmail.com",
    altEmails: ["merlinmargaret2008@gmail.com"],
    role: "Head of Logistics",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/merlin-margarete-head-of-logistics.jpg",
    bio: "Commanding venue logistics, committee chamber setups, equipment, and on-ground flow.",
    tags: ["Logistics", "Operations"],
    tone: 3,
  },
  {
    id: "usg-security-vignesh",
    name: "Vignesh Goud",
    email: "vigzxy2812@gmail.com",
    role: "USG Security",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/vignesh-goud-usg-security.jpg",
    bio: "Overseeing campus security, delegate safety protocols, and orderly movement across the venue.",
    tags: ["Security", "Operations"],
    tone: 4,
  },
  {
    id: "oc-head-anshu",
    name: "Anshu Madhav",
    email: "anshoemadhow@gmail.com",
    role: "OC Head",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/anshumadhav-ochead.jpg",
    bio: "Leading the Organizing Committee, on-site personnel orchestration, and conference infrastructure.",
    tags: ["OC Head", "Ground Ops"],
    tone: 4,
  },
  {
    id: "oc-head-devansh",
    name: "Devansh Gupta",
    email: "devansh.g20110@gmail.com",
    altEmails: ["h2614420@dpshyderabad.com"],
    role: "OC Head",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/devansh-gupta-oc-head.jpg",
    bio: "Leading ground logistics, OC coordination, and seamless conference-day execution.",
    tags: ["OC Head", "Ground Ops"],
    tone: 5,
  },
  {
    id: "del-affairs-dhanvi",
    name: "Dhanvi Chowdary",
    email: "dhanvicp10@gmail.com",
    role: "Delegate Affairs",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/dhanvi-chowdary-del-affairs.jpg",
    bio: "Overseeing delegate onboarding, allocations, query resolution, and participant support.",
    tags: ["Delegate Affairs", "Support"],
    tone: 1,
  },
  {
    id: "usg-del-affairs-parinitha",
    name: "Parinitha Kadiri",
    email: "parinithak@sis.edu.in",
    altEmails: ["parinithakadiri@gmail.com"],
    role: "USG Delegate Affairs",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/parinitha-kadiri-usg-delegate-affairs.jpg",
    bio: "Managing delegate communications, committee rosters, and diplomatic facilitation.",
    tags: ["Delegate Affairs", "Operations"],
    tone: 2,
  },
  {
    id: "usg-outreach-dhairya",
    name: "Dhairya Agarwal",
    email: "dhairya.ag2@gmail.com",
    role: "USG Outreach",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/dhairya-agarwal-usg-outreach.jpg",
    bio: "Driving pan-city delegate outreach, school partnerships, and institutional registrations.",
    tags: ["Outreach", "PR"],
    tone: 3,
  },
  {
    id: "usg-outreach-sheldon",
    name: "Sheldon Muthuraj",
    email: "sheldonmuthuraj31@gmail.com",
    role: "USG Outreach",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/sheldon-muthuraj-usg-outreach.jpg",
    bio: "Expanding youth outreach, regional networks, and institutional delegation participation.",
    tags: ["Outreach", "Networks"],
    tone: 4,
  },
  {
    id: "usg-outreach-gnanachaitanya",
    name: "Gnanachaitanya Gattupally",
    email: "gnanachaitanyapersonal2@gmail.com",
    role: "USG Outreach",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/gnanachaitanya-gattupally-usg-outreach.jpg",
    bio: "Building institutional outreach, school connections, and delegate participation across Hyderabad.",
    tags: ["Outreach", "Networks"],
    tone: 5,
  },
  {
    id: "head-design-ronith",
    name: "Ronith Raj",
    email: "ron.888.rwb@gmail.com",
    role: "Head of Design",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/ronith-raj-head-of-design.jpg",
    bio: "Crafting the brand identity, visual style, and print deliverables of Resolve MUN 2.0.",
    tags: ["Design", "Branding"],
    tone: 5,
  },
  {
    id: "head-editing-charan",
    name: "Charan Boddupalli",
    role: "Head of Editing",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/charan-boddupalli-editor.jpg",
    bio: "Leading video production, motion graphics, and visual storytelling for Resolve MUN 2.0.",
    tags: ["Editing", "Media"],
    tone: 1,
  },
  {
    id: "usg-cc-himavarshith",
    name: "Hima Varshith",
    email: "himavarshith672@gmail.com",
    role: "USG Content Creation",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/himavarshith-cc.jpg",
    bio: "Curating official conference publications, editorial releases, and media copy for Resolve MUN 2.0.",
    tags: ["Content", "Media"],
    tone: 2,
  },
  {
    id: "usg-cc-abhinaya",
    name: "Abhinaya Reddy",
    role: "USG Content Creation",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/abhinayareddy-usgcontentcreation.jpg",
    bio: "Drafting official press memos, social broadcasts, and delegate briefings.",
    tags: ["Content", "Media"],
    tone: 3,
  },
  {
    id: "usg-cc-kanishka",
    name: "Kanishka Gundi",
    role: "USG Content Creation",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/kanishkagundi-cc.jpg",
    bio: "Directing collaborative writing, communications strategy, and editorial releases.",
    tags: ["Content", "Editorial"],
    tone: 4,
  },
  {
    id: "usg-cc-keerthi",
    name: "Keerthi Nagarajan",
    email: "keerthinag24@gmail.com",
    role: "USG Content Creation",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/keerthi-nagarajan-usg-cc.jpg",
    bio: "Creating official conference copy, committee announcements, and media campaigns.",
    tags: ["Content", "Media"],
    tone: 5,
  },
  {
    id: "usg-marketing-medhansh",
    name: "Medhansh R",
    email: "medhansh997@gmail.com",
    role: "USG Marketing",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/medhansh-r-usg-of-marketing.jpg",
    bio: "Leading digital campaigns, audience growth, and Resolve MUN 2.0 brand reach.",
    tags: ["Marketing", "Growth"],
    tone: 1,
  },
  {
    id: "usg-marketing-mokshagn",
    name: "Mokshagn Chowdary",
    email: "mokshagn.g@gmail.com",
    role: "USG Marketing",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/mokshagnchowdary-usgmarketing.jpg",
    bio: "Spearheading promotional strategy, campus visibility, and delegate engagement.",
    tags: ["Marketing", "Growth"],
    tone: 2,
  },
  {
    id: "usg-marketing-niyati",
    name: "Niyati",
    email: "niyatihosur6@gmail.com",
    role: "USG Marketing",
    team: "Resolve MUN 2.0",
    image: "/images/secretariat/niyati-usg-marketing.jpg",
    bio: "Driving social media campaigns, outreach creatives, and conference publicity.",
    tags: ["Marketing", "Social"],
    tone: 3,
  },
];

function getMemberEmails(member) {
  const list = [];
  if (member.email) list.push(member.email.toLowerCase().trim());
  if (Array.isArray(member.altEmails)) {
    for (const e of member.altEmails) {
      if (e) list.push(String(e).toLowerCase().trim());
    }
  }
  return list;
}

export const KNOWN_MEMBER_EMAILS = new Set(
  BASE_MEMBERS.flatMap((m) => getMemberEmails(m))
);

function normalizeWords(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function isExactPersonNameMatch(memberName, candidateName) {
  const mWords = normalizeWords(memberName);
  const cWords = normalizeWords(candidateName);
  if (mWords.length === 0 || cWords.length === 0) return false;
  const mFull = mWords.join(" ");
  const cFull = cWords.join(" ");
  if (mFull === cFull) return true;
  // Require the primary given name (first word, >= 4 chars) to match as a full word,
  // and if both have last names, ensure they don't contradict each other.
  const mFirst = mWords[0];
  const cFirst = cWords[0];
  if (mFirst.length >= 4 && mFirst === cFirst) {
    if (mWords.length > 1 && cWords.length > 1) {
      return mWords[mWords.length - 1] === cWords[cWords.length - 1];
    }
    return true;
  }
  return false;
}

export function matchOverrideForMember(member, bios) {
  if (!Array.isArray(bios) || bios.length === 0) return null;
  const emails = getMemberEmails(member);

  // 1. Strict exact email match for all members with known emails (zero cross-member collisions)
  if (emails.length > 0) {
    for (const row of bios) {
      const rEmail = String(row.email || "").toLowerCase().trim();
      if (rEmail && emails.includes(rEmail)) return row;
    }
    return null;
  }

  // 2. For members without an email on file yet: ONLY match unassigned emails by strict full/first name
  for (const row of bios) {
    const rEmail = String(row.email || "").toLowerCase().trim();
    if (rEmail && KNOWN_MEMBER_EMAILS.has(rEmail)) continue;
    if (isExactPersonNameMatch(member.name, row.fullName)) {
      return row;
    }
  }
  return null;
}

export function matchReferralForMember(member, topCodes) {
  if (!Array.isArray(topCodes) || topCodes.length === 0) return null;
  const emails = getMemberEmails(member);

  // 1. Strict exact email match first
  if (emails.length > 0) {
    for (const row of topCodes) {
      if (!row.code) continue;
      const rEmail = String(row.ownerEmail || "").toLowerCase().trim();
      if (rEmail && emails.includes(rEmail)) return row.code;
    }
    return null;
  }

  // 2. Strict name match only against rows not already owned by another known member
  for (const row of topCodes) {
    if (!row.code) continue;
    const rEmail = String(row.ownerEmail || "").toLowerCase().trim();
    if (rEmail && KNOWN_MEMBER_EMAILS.has(rEmail)) continue;
    if (isExactPersonNameMatch(member.name, row.ownerName)) {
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
    const claimedEmails = new Set(KNOWN_MEMBER_EMAILS);

    const baseMapped = BASE_MEMBERS.map((m) => {
      const override = matchOverrideForMember(m, customBios);
      if (override?.email) claimedEmails.add(override.email.toLowerCase().trim());
      // If a member without a hardcoded email just onboarded in secretariat_roster,
      // auto-attach their live email so their highest-commission referral QR connects immediately.
      const effectiveMember =
        !m.email && override?.email ? { ...m, email: override.email } : m;
      const topCode = matchReferralForMember(effectiveMember, topCodes);
      const qrUrl = topCode
        ? `https://resolvemun.in/register/delegate?ref=${encodeURIComponent(topCode)}`
        : "https://resolvemun.in/register/delegate";
      return {
        ...effectiveMember,
        bio: override?.bio || m.bio,
        image: override?.avatarUrl || m.image,
        referralCode: topCode || "",
        qrUrl,
      };
    });

    // Automatically append any newly onboarded Secretariat member who uploaded a badge photo
    const normKey = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9 ]/g, "").trim();
    const claimedFirstRole = new Set(
      baseMapped.map((m) => `${normKey(m.name).split(" ")[0] || ""}|${normKey(m.role)}`)
    );
    const dynamicExtras = [];
    for (let i = 0; i < customBios.length; i++) {
      const row = customBios[i];
      const em = String(row.email || "").toLowerCase().trim();
      if (!em || claimedEmails.has(em)) continue;
      if (!row.onboarded || !row.avatarUrl) continue;
      const firstRoleKey = `${normKey(row.fullName).split(" ")[0] || ""}|${normKey(row.allottedRole)}`;
      if (firstRoleKey !== "|" && claimedFirstRole.has(firstRoleKey)) continue;
      claimedEmails.add(em);
      if (firstRoleKey !== "|") claimedFirstRole.add(firstRoleKey);

      const dynMember = {
        id: `sec-auto-${em.replace(/[^a-z0-9]/g, "").slice(0, 14)}`,
        name: row.fullName || em.split("@")[0],
        email: em,
        role: row.allottedRole || "Secretariat",
        team: "Resolve MUN 2.0",
        image: row.avatarUrl,
        bio: row.bio || `${row.allottedRole || "Secretariat"} at Resolve MUN 2.0.`,
        tone: ((baseMapped.length + dynamicExtras.length) % 5) + 1,
      };
      const topCode = matchReferralForMember(dynMember, topCodes);
      dynamicExtras.push({
        ...dynMember,
        referralCode: topCode || "",
        qrUrl: topCode
          ? `https://resolvemun.in/register/delegate?ref=${encodeURIComponent(topCode)}`
          : "https://resolvemun.in/register/delegate",
      });
    }

    return [...baseMapped, ...dynamicExtras];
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
