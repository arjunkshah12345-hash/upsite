export type LeadStatus =
  | "new"
  | "audited"
  | "generated"
  | "drafted"
  | "approved"
  | "sent"
  | "skipped"
  | "unsubscribed";

export type SourceName = "osm" | "google" | "csv" | "sample";

export interface Lead {
  id: string;
  name: string;
  category: string;
  address?: string;
  city?: string;
  phone?: string;
  email?: string;
  /** Where the email address came from. We never guess addresses. */
  emailSource?: "listing" | "their-website" | "manual" | "csv";
  website?: string;
  lat?: number;
  lon?: number;
  openingHours?: string;
  rating?: number;
  reviewCount?: number;
  source: SourceName;
  sourceRef: string;
  sourceAttribution: string;
  createdAt: string;
  updatedAt: string;
  status: LeadStatus;
  notes?: string;
  audit?: Audit;
  site?: GeneratedSite;
  draft?: EmailDraft;
  sentAt?: string;
}

export type Severity = "high" | "medium" | "low";

export interface Issue {
  id: string;
  severity: Severity;
  weight: number;
  label: string;
  detail: string;
  /** One plain-English sentence fragment that can go into an email. */
  pitch: string;
}

export interface Audit {
  checkedAt: string;
  url?: string;
  finalUrl?: string;
  reachable: boolean;
  httpStatus?: number;
  https?: boolean;
  sslValid?: boolean;
  responseMs?: number;
  htmlBytes?: number;
  hasViewport?: boolean;
  title?: string;
  metaDescription?: string;
  copyrightYear?: number;
  oldTech: string[];
  hasTelLink?: boolean;
  hasContactPath?: boolean;
  hasStructuredData?: boolean;
  parked?: boolean;
  robotsBlocked?: boolean;
  pagespeedScore?: number;
  emailsFound: string[];
  issues: Issue[];
  /** 0-100. Higher = better opportunity (worse current web presence). */
  score: number;
  grade: "hot" | "warm" | "cold";
}

export interface GeneratedSite {
  dir: string;
  agent: string;
  generatedAt: string;
  durationMs: number;
  screenshot?: string;
  warnings: string[];
  /** Public URL where the user deployed the preview, if they did. */
  publicUrl?: string;
}

export interface EmailDraft {
  to: string;
  subject: string;
  subjectAlternatives: string[];
  body: string;
  writer: string;
  createdAt: string;
  updatedAt: string;
  lintWarnings: string[];
  approvedAt?: string;
  /** Hash of to+subject+body at approval time. Any edit revokes approval. */
  approvedHash?: string;
}

export interface SendRecord {
  leadId: string;
  to: string;
  subject: string;
  transport: string;
  at: string;
  messageId?: string;
  file?: string;
}
