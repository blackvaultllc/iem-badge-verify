export interface Project {
  title: string;
  note?: string;
  /** Only projects with status "active" are shown on public verify pages. */
  status: 'active' | 'inactive';
}

/** A website/domain shown on a holder's public scan profile. */
export interface ProfileWebsite {
  name: string;
  /** Web address, when one exists. */
  url?: string;
  /** Plain status as recorded, e.g. "Active", "On record", "Not yet live". */
  status: string;
  note?: string;
}

/** An experience entry shown on a holder's public scan profile. */
export interface ProfileExperience {
  role: string;
  organization?: string;
  note?: string;
}

/** A duty the holder is currently signed on for with the company —
 * shown on the scan profile as what the agent is ACTIVE on (security,
 * a property, a company role), i.e. what the badge authorizes. */
export interface ProfileAssignment {
  /** The duty or role, e.g. "Security — signed on", "CEO / Owner". */
  role: string;
  /** Company, property or client the duty is under. */
  organization?: string;
  /** Plain status as recorded, e.g. "ACTIVE". */
  status: string;
  note?: string;
}

/** A document image filed in a holder's portfolio, shown on the scan
 * profile (owner's ID, vehicle title, insurance card, contact cards). */
export interface ProfileDocument {
  /** Short label shown over the document, e.g. "Alabama ID — front". */
  label: string;
  /** Path to the cropped document image. */
  image: string;
  /** Optional path to the full original file (e.g. the signed PDF);
   * when present, the image links to it. */
  file?: string;
  /** Plain note under the document, when one is recorded. */
  note?: string;
}

/** A professional-network contact shown on a holder's public scan profile. */
export interface ProfileContact {
  /** The contact's name, when the owner has supplied it. */
  name?: string;
  role: string;
  organization?: string;
  note?: string;
}

export interface ColorScheme {
  name: string;
  background: string;
  accent: string;
  text: string;
}

export interface Badge {
  serial: string;
  agentNumber: string;
  name: string;
  role: string;
  company: string;
  affiliation: { type: 'iem' | 'contract'; contractId?: string };
  scheme: ColorScheme;
  projects: Project[];
  /** Credentials listed on the holder's public scan profile, when recorded. */
  credentials?: string[];
  /** Websites/domains listed on the holder's public scan profile. */
  websites?: ProfileWebsite[];
  /** Experience entries listed on the holder's public scan profile. */
  experience?: ProfileExperience[];
  /** Professional-network contacts on the holder's public scan profile. */
  contacts?: ProfileContact[];
  /** Standing note under the contacts list, e.g. numbers to be added. */
  contactsNote?: string;
  status: 'active' | 'revoked';
  photoUrl?: string | null;
  /** Image of the physical badge card the holder carries, shown on the
   * scan profile so a scanner can compare it with the card in front of
   * them. Absent when no card image is on file for the badge. */
  badgeImage?: string;
  /** Documents filed in the holder's portfolio, shown on the scan profile
   * under "Documents on file". Absent when none are on file. */
  documents?: ProfileDocument[];
  /** What the holder is currently ACTIVE on for the company, shown on
   * the scan profile under "Active duty & assignments". */
  assignments?: ProfileAssignment[];
  issuedAt: string;
  /** Phone number tied to the badge for the misplaced-badge flow. May be ''. */
  phone?: string;
  /** Why the badge was revoked, e.g. "reported misplaced". */
  revocationReason?: string;
  /** ISO timestamp when the holder reported the badge misplaced. */
  misplacedReportedAt?: string;
}

export interface Contract {
  id: string;
  property: string;
  client: string;
  location: string;
  services: string;
  status: string;
}

export const IEM_SCHEME: ColorScheme = {
  name: 'I-E-M Gold/Black',
  background: '#0b0b0d',
  accent: '#d4af37',
  text: '#f5efdd',
};
