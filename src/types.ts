export interface Project {
  title: string;
  note?: string;
  /** Only projects with status "active" are shown on public verify pages. */
  status: 'active' | 'inactive';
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
  status: 'active' | 'revoked';
  photoUrl?: string | null;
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
