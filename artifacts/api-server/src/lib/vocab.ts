import { normalize } from "./matchmaking/validate";

// Shared vocabulary for onboarding choices and matching: career paths,
// industries, hobbies and groups of related majors.

export type CareerPathId =
  | "consulting" | "business_analyst" | "product" | "data_analytics" | "cybersecurity"
  | "it_project_management" | "erp_crm" | "ux" | "sales_engineering" | "software"
  | "finance" | "marketing" | "healthcare" | "engineering" | "education"
  | "research" | "design" | "public_service" | "entrepreneurship" | "exploring";

export const CAREER_PATHS: readonly { id: CareerPathId; label: string; description: string }[] = [
  { id: "consulting", label: "Consulting", description: "Help companies solve business problems by researching, analyzing and recommending changes." },
  { id: "business_analyst", label: "Business analyst", description: "Turn what a team needs into clear requirements and processes that tech teams can build." },
  { id: "product", label: "Product management", description: "Decide what a product should do next by talking to users and working with designers and engineers." },
  { id: "data_analytics", label: "Data analytics", description: "Find patterns in data and turn them into charts and answers that guide decisions." },
  { id: "cybersecurity", label: "Cybersecurity", description: "Protect systems and data by finding weak spots, watching for threats and responding to attacks." },
  { id: "it_project_management", label: "IT project management", description: "Plan tech projects and keep people, schedules and budgets on track until launch." },
  { id: "erp_crm", label: "ERP & CRM systems", description: "Set up and tailor business software like SAP or Salesforce so companies run smoothly." },
  { id: "ux", label: "UX research & design", description: "Study how people use products and design screens and flows that are easy to use." },
  { id: "sales_engineering", label: "Sales engineering", description: "Explain technical products to customers and show how they solve real problems." },
  { id: "software", label: "Software engineering", description: "Write, test and ship code that powers apps, websites and systems." },
  { id: "finance", label: "Finance", description: "Analyze money decisions like investments, budgets and deals for companies or clients." },
  { id: "marketing", label: "Marketing", description: "Find the right audience and create campaigns and content that get them interested." },
  { id: "healthcare", label: "Healthcare", description: "Care for patients or improve how health services are delivered." },
  { id: "engineering", label: "Engineering", description: "Design, build and test physical things like machines, structures and devices." },
  { id: "education", label: "Education", description: "Teach, mentor and design learning experiences that help people grow." },
  { id: "research", label: "Research", description: "Ask questions, run studies or experiments, and share what you discover." },
  { id: "design", label: "Design", description: "Create visuals, products or spaces that communicate ideas and look good." },
  { id: "public_service", label: "Public service", description: "Work for government or nonprofits on policy, programs and community needs." },
  { id: "entrepreneurship", label: "Entrepreneurship", description: "Start something new, test ideas quickly and build a business from the ground up." },
  { id: "exploring", label: "Not sure yet, exploring", description: "Still figuring it out and open to meeting people across many different paths." },
];

export const INDUSTRIES: readonly { id: string; label: string; keywords: string[] }[] = [
  { id: "healthcare", label: "Healthcare", keywords: ["health", "healthcare", "hospital", "clinic", "patient", "medical", "nursing", "pharmacy", "wellness"] },
  { id: "climate", label: "Climate", keywords: ["climate", "clean energy", "solar", "sustainability", "sustainable", "environment", "renewable", "carbon"] },
  { id: "finance", label: "Finance", keywords: ["finance", "financial", "bank", "banking", "investing", "fintech", "lending", "accounting"] },
  { id: "education", label: "Education", keywords: ["education", "school", "teaching", "students", "learning", "edtech", "classroom"] },
  { id: "sports", label: "Sports", keywords: ["sports", "athletes", "athletic", "fitness", "team", "coaching"] },
  { id: "media_entertainment", label: "Media & entertainment", keywords: ["media", "entertainment", "film", "music", "games", "gaming", "journalism", "streaming"] },
  { id: "retail", label: "Retail", keywords: ["retail", "ecommerce", "e-commerce", "store", "shopping", "consumer", "brand", "fashion"] },
  { id: "government", label: "Government", keywords: ["government", "policy", "public sector", "city", "civic", "federal", "state"] },
  { id: "nonprofit", label: "Nonprofit", keywords: ["nonprofit", "non-profit", "community", "social impact", "advocacy", "charity"] },
  { id: "tech", label: "Tech", keywords: ["tech", "technology", "software", "app", "startup", "ai", "data", "cloud"] },
  { id: "manufacturing", label: "Manufacturing", keywords: ["manufacturing", "factory", "supply chain", "production", "hardware", "aerospace", "automotive"] },
  { id: "travel_hospitality", label: "Travel & hospitality", keywords: ["travel", "hospitality", "hotel", "tourism", "restaurant", "airline", "events"] },
];

// Roster interests are listed verbatim (existing rows are never edited), so
// a few keep their original sentence-style capitalization.
export const HOBBIES: readonly string[] = [
  // From the existing sample roster
  "Basketball", "Beadwork", "Bouldering", "Camping", "Chess", "Cooking", "Cycling", "Dance",
  "Drawing", "Film", "Gaming", "Gardening", "Hiking", "Indie music", "Photography", "Piano",
  "Podcasts", "Poetry", "Reading", "Running", "Skateboarding", "Soccer", "Surfing", "Thrifting",
  "Trail running", "Travel", "Volunteering", "Woodworking", "Yoga",
  // Common additions
  "Gym", "Intramural sports", "Faith community", "Greek life", "Entrepreneurship club",
  "Music production", "Volleyball", "Tennis", "Swimming", "Baking", "Board games", "Anime",
  "Writing", "Fashion",
];

// A major may appear in several groups; related majors are the union.
export const MAJOR_GROUPS: readonly string[][] = [
  // Business & technology
  ["MIS", "Computer Science", "Information Science", "Data Science", "Business", "Accounting", "Finance",
    "Cybersecurity", "Statistics", "Entrepreneurship", "Economics"],
  // Business operations & people
  ["Business", "Marketing", "Supply Chain Management", "Hospitality Management", "Human Resources",
    "Entrepreneurship", "Communications", "Finance", "Accounting", "Economics"],
  // Health
  ["Nursing", "Public Health", "Kinesiology", "Pharmacy", "Nutrition Science", "Physical Therapy",
    "Biomedical Engineering", "Psychology", "Chemistry", "Biology"],
  // Engineering
  ["Mechanical Engineering", "Biomedical Engineering", "Industrial Engineering", "Civil Engineering",
    "Aerospace Engineering", "Electrical Engineering", "Computer Science", "Chemistry", "Industrial Design"],
  // Design & media
  ["Graphic Design", "Architecture", "Industrial Design", "Game Design", "Film and Media", "Communications",
    "Journalism", "Marketing", "Cognitive Science"],
  // Social science & policy
  ["Psychology", "Sociology", "Public Policy", "Political Science", "Economics", "Social Work",
    "Anthropology", "Linguistics", "Cognitive Science", "Urban Planning", "Deaf Studies", "Public Health"],
  // Environment
  ["Environmental Science", "Marine Biology", "Agricultural Science", "Urban Planning", "Civil Engineering",
    "Chemistry", "Public Policy", "Biology"],
  // Education
  ["Education", "Linguistics", "Deaf Studies", "Social Work", "Psychology", "Kinesiology"],
];

/**
 * Typed variants that count as MIS for matching only. Kept out of
 * `normalize`, which also drives grounding checks, so "Computer Information
 * Systems" does not turn into "computer mis" there.
 */
export const MIS_SYNONYMS: readonly string[] = [
  "Information Systems", "Info Systems", "Computer Information Systems", "Business Information Systems",
  "Management Info Systems", "CIS", "M.I.S",
];
const misSynonyms = new Set(MIS_SYNONYMS.map(normalize));
const MIS = normalize("MIS");

/** Normalized major with matching-only synonyms folded in ("CIS" -> "mis"). */
export function canonicalMajor(major: string): string {
  const s = normalize(major);
  return misSynonyms.has(s) ? MIS : s;
}

const normalizedGroups = MAJOR_GROUPS.map((group) => group.map(canonicalMajor));

/** Canonical majors sharing a group with `major`, excluding the major itself. */
export function relatedMajors(major: string): Set<string> {
  const self = canonicalMajor(major);
  const related = new Set<string>();
  for (const group of normalizedGroups) {
    if (group.includes(self)) for (const m of group) related.add(m);
  }
  related.delete(self);
  return related;
}
