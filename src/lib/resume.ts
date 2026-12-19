/**
 * The Résumé page lists roles, education and certificates as one kind of
 * row (docs/03-components.md §4.2). Each collection is mapped to this shared
 * shape so the list never needs to know which it is showing.
 */
import type { CollectionEntry } from "astro:content";

export interface ResumeEntry {
  /** A role, a qualification or a certificate. */
  title: string;
  /** A company, an institution or an issuer. */
  place: string;
  placeUrl?: string;
  /** "YYYY-MM". A certificate's issue date. */
  startDate: string;
  /** "YYYY-MM"; absent means current or in progress. */
  endDate?: string;
  /** A certificate has one date, not a range. */
  single?: boolean;
  location?: string;
  /** The one line that opens under the row. */
  summary?: string;
  credentialId?: string;
  credentialUrl?: string;
  order: number;
}

type Role = CollectionEntry<"experience">["data"];
type Education = CollectionEntry<"education">["data"];
type Certificate = CollectionEntry<"certificates">["data"];

export function fromRole(role: Role): ResumeEntry {
  return {
    title: role.role,
    place: role.company,
    placeUrl: role.companyUrl,
    startDate: role.startDate,
    endDate: role.endDate,
    location: role.location,
    summary: role.summary,
    order: role.order,
  };
}

export function fromEducation(entry: Education): ResumeEntry {
  return {
    title: entry.qualification,
    place: entry.institution,
    placeUrl: entry.institutionUrl,
    startDate: entry.startDate,
    endDate: entry.endDate,
    location: entry.location,
    summary: entry.summary,
    order: entry.order,
  };
}

export function fromCertificate(entry: Certificate): ResumeEntry {
  return {
    title: entry.name,
    place: entry.issuer,
    startDate: entry.issued,
    single: true,
    credentialId: entry.credentialId,
    credentialUrl: entry.credentialUrl,
    order: entry.order,
  };
}

/** Newest first: ascending `order`, which the content files set. */
export function byOrder(entries: ResumeEntry[]): ResumeEntry[] {
  return [...entries].sort((a, b) => a.order - b.order);
}
