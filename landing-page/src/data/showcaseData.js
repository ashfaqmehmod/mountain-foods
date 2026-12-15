// ============================================================================
// STATIC PROJECT PRESENTATION DATA (landing-page/src/data/showcaseData.js)
// ============================================================================
// Grounded directly in Swap Point's approved FDE Capstone PRD (docs/PRD.md)
// with zero fabricated user interviews, fake percentages, or live DB calls.
// ============================================================================

export const HERO_SWAP_SCENARIOS = [
  {
    id: "tech",
    label: "Tech & Audio Swap",
    matchScore: 94,
    cityPair: "Karachi ↔ Lahore",
    cashNote: "+ Rs. 500 Cash Top-up",
    left: {
      title: "Keychron K2 Mechanical Keyboard",
      category: "Electronics",
      condition: "Like New",
      valuePkr: "Rs. 14,500",
      image: "/images/mechanical-keyboard.jpg",
      owner: "Karachi Swap Corner",
    },
    right: {
      title: "Sony WH-CH720N Headphones",
      category: "Electronics",
      condition: "Good",
      valuePkr: "Rs. 15,000",
      image: "/images/wireless-headphones.jpg",
      owner: "Lahore Tech & Pantry",
    },
    rationale:
      "Direct desire overlap (keyboard ↔ headphones), fair Rs. 500 value balance, both verified by owner review.",
  },
  {
    id: "hobby",
    label: "Music & Tablet Trade",
    matchScore: 89,
    cityPair: "Islamabad Local Meetup",
    cashNote: "+ Rs. 6,000 Cash Top-up",
    left: {
      title: "Yamaha Acoustic Guitar + Stand",
      category: "Others",
      condition: "Like New",
      valuePkr: "Rs. 26,000",
      image: "/images/acoustic-guitar.jpg",
      owner: "F-7 Music Exchange",
    },
    right: {
      title: "11-Inch Tablet with Stylus",
      category: "Mobiles & Tablets",
      condition: "Good",
      valuePkr: "Rs. 32,000",
      image: "/images/smart-tablet.jpg",
      owner: "Rawalpindi Digital Desk",
    },
    rationale:
      "Both traders seek each other's category with clear Rs. 6,000 cash top-up agreed before locking terms.",
  },
  {
    id: "study",
    label: "Study & Sports Gear",
    matchScore: 86,
    cityPair: "Karachi ↔ Rawalpindi",
    cashNote: "Cash Difference Negotiable",
    left: {
      title: "Algorithm Design & Clean Code Set",
      category: "Books & Study",
      condition: "Like New",
      valuePkr: "Rs. 4,500",
      image: "/images/programming-books.jpg",
      owner: "NED Campus Books",
    },
    right: {
      title: "English Willow Cricket Bat Set",
      category: "Sports & Fitness",
      condition: "Good",
      valuePkr: "Rs. 9,500",
      image: "/images/cricket-bat.jpg",
      owner: "Pindi Sports Hub",
    },
    rationale:
      "Same-week meetup option with transparent condition notes and dual completion confirmations.",
  },
];

export const PROBLEM_POINTS = [
  "People across Pakistan keep working electronics, textbooks, kitchen gear, and hobby equipment unused at home because reselling for cash feels slow and full of lowball messages.",
  "Existing Facebook groups and WhatsApp chats bury swap posts in unsearchable feeds with no standardized condition labels or PKR valuation benchmarks.",
  "Direct 1-for-1 trades fail when values don't match cleanly or when one trader backs out without a structured confirmation record.",
];

export const SOLUTION_POINTS = [
  "AI-Assisted Listing Drafts: OpenAI Vision inspects product photos and notes to draft titles, categories, PKR estimates, and safety checks in seconds.",
  "Smart Compatibility + Cash Top-up: Hybrid matching ranks relevant peer items and calculates fair PKR cash gaps to balance unequal trades.",
  "Human-in-the-Loop Governance: Traders always review & approve listings, negotiate in private chat, and dual-confirm terms and handoff completion.",
];

export const USER_ROLES = [
  {
    role: "Product Owner",
    responsibility:
      "Creates a personal shop, uploads item photos, edits AI suggestions, explicitly approves listing publication, and responds to swap offers.",
    humanGate: "Must click Approve & Publish before any listing becomes searchable.",
  },
  {
    role: "Product Seeker",
    responsibility:
      "Searches by city, category, condition, and PKR range; inspects AI swap recommendations; proposes offers with optional PKR top-up.",
    humanGate: "Explicitly confirms final terms and physical handoff completion.",
  },
  {
    role: "Personal Shop Owner",
    responsibility:
      "Curates a public `/shops/:slug` storefront displaying verified completed swaps, active inventory, city preference, and 1–5 star ratings.",
    humanGate: "Owns shop bio, city, meetup instructions, and post-swap reviews.",
  },
  {
    role: "Admin / Moderator",
    responsibility:
      "Reviews safety-flagged listings, inspects OpenAI & Resend audit logs, resolves exchange disputes, and suspends abusive accounts.",
    humanGate: "Reviews flagged queues manually before activating or rejecting items.",
  },
];

export const WORKFLOW_STAGES = [
  {
    step: "Stage 01",
    title: "Shop Onboarding & Photo Upload",
    stepsCovered: "Steps 1–3",
    description:
      "Registered user opens a personal shop, creates a draft listing, and uploads a validated JPEG/PNG/WebP photo (<= 5 MB).",
    gate: "Draft remains private; invisible in public marketplace.",
  },
  {
    step: "Stage 02",
    title: "OpenAI Vision & Validation",
    stepsCovered: "Steps 4–6",
    description:
      "OpenAI Vision extracts title, category, condition, PKR range, tags, and prohibited-item safety flags validated by Pydantic.",
    gate: "Automatic deterministic fallback if external AI times out.",
  },
  {
    step: "Stage 03",
    title: "Human Review & Match Ranking",
    stepsCovered: "Steps 7–11",
    description:
      "Owner edits or approves AI suggestions to publish. Once active, Swap Point ranks compatible offers and enables swap proposals.",
    gate: "Mandatory human approval (`user_approved_at`) + safety routing.",
  },
  {
    step: "Stage 04",
    title: "Negotiation, Dual Locks & Reviews",
    stepsCovered: "Steps 12–17",
    description:
      "Participants counteroffer, chat privately, receive Resend email alerts, lock items via dual term confirmation, hand off, and leave reviews.",
    gate: "Both parties must confirm final terms & completion independently.",
  },
];

export const AI_VISION_SAMPLE = {
  model: "gpt-4o-mini (Vision + JSON Schema)",
  confidence: "92%",
  safetyFlag: false,
  suggestedTitle: "Keychron K2 Wireless Mechanical Keyboard",
  suggestedCategory: "Electronics",
  suggestedCondition: "like_new",
  estimatedRange: "Rs. 13,000 – Rs. 16,000",
  tags: ["mechanical-keyboard", "wireless", "keychron", "workstation"],
};

export const ARCHITECTURE_LAYERS = [
  {
    layer: "Frontend Presentation",
    tech: "React 19 + Vite 6 + Tailwind CSS v4",
    details:
      "Marketplace filters, AI listing review wizard, personal shops (`/shops/:slug`), Negotiation Room chat, and `/admin` Moderation Console.",
  },
  {
    layer: "Backend API Service",
    tech: "FastAPI + SQLModel + Pydantic + Alembic",
    details:
      "Strict layered design (`routers -> services -> crud -> models/schemas`), `scrypt` + HS256 JWT auth, IDOR guards, and `SELECT ... FOR UPDATE` locking.",
  },
  {
    layer: "PostgreSQL Database",
    tech: "PostgreSQL 16 (22 Tables, Soft Deletes)",
    details:
      "Persists users, shops, products, AI analyses, match recommendations, exchanges, events, private messages, reviews, moderation logs, and email audits.",
  },
  {
    layer: "External Integrations",
    tech: "OpenAI API + Resend Email + 24-Case Eval",
    details:
      "Real multimodal OpenAI Vision + semantic matching (`openai` SDK) and transactional notifications (`resend` SDK) backed by a 24-case evaluation harness.",
  },
];

export const CAPSTONE_COMPLIANCE = [
  "Req 1 — Real Business Problem (Pakistan P2P Barter)",
  "Req 2 — Complete 17-Step Workflow with DB Updates",
  "Req 3 — Meaningful OpenAI Vision & Match Ranking",
  "Req 4 — Two Real External Integrations (OpenAI + Resend)",
  "Req 5 — Persistent 22-Table PostgreSQL + Alembic Schema",
  "Req 6 — Mandatory Human-in-the-Loop Approval Gates",
  "Req 7 — Auth, Structured Logs & Vercel/Render Configs",
  "Req 8 — 16 Pytest Integration Tests + 24-Case AI Eval",
];

export const DEMO_TIMELINE = [
  { time: "0:00 – 0:45", title: "Problem Statement & Live Storefront Filters" },
  { time: "0:45 – 2:00", title: "Photo Upload -> OpenAI Vision -> Human Edit & Approve" },
  { time: "2:00 – 3:45", title: "AI Swap Match -> Offer + Cash Top-up -> Chat & Dual Locks" },
  { time: "3:45 – 4:30", title: "Resend Email Audit & `/admin` Moderation Console" },
  { time: "4:30 – 5:00", title: "16 Pytest Cases + 24-Case AI Evaluation Results" },
];
