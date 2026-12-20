import { describe, expect, it } from "vitest";
import { byDate, fromCertificate, fromEducation, fromRole } from "@/lib/resume";

describe("fromRole", () => {
  it("maps a role onto the shared row shape", () => {
    expect(
      fromRole({
        role: "Engineer",
        company: "Acme",
        companyUrl: "https://acme.example",
        startDate: "2024-03",
        location: "Remote",
        summary: "Did a thing.",
      }),
    ).toEqual({
      title: "Engineer",
      place: "Acme",
      placeUrl: "https://acme.example",
      startDate: "2024-03",
      endDate: undefined,
      location: "Remote",
      summary: "Did a thing.",
    });
  });
});

describe("fromEducation", () => {
  it("maps a qualification without a summary", () => {
    expect(
      fromEducation({
        qualification: "BSc Computer Science",
        institution: "University",
        startDate: "2017-09",
        endDate: "2021-06",
      }),
    ).toMatchObject({
      title: "BSc Computer Science",
      place: "University",
      startDate: "2017-09",
      endDate: "2021-06",
      summary: undefined,
    });
  });
});

describe("fromCertificate", () => {
  it("maps a certificate to one date, with its credential", () => {
    expect(
      fromCertificate({
        name: "Cloud Practitioner",
        issuer: "Cloud Board",
        issued: "2024-05",
        credentialId: "CP-1",
        credentialUrl: "https://verify.example/CP-1",
      }),
    ).toEqual({
      title: "Cloud Practitioner",
      place: "Cloud Board",
      startDate: "2024-05",
      single: true,
      credentialId: "CP-1",
      credentialUrl: "https://verify.example/CP-1",
    });
  });
});

describe("byDate", () => {
  const row = (title: string, startDate: string, endDate?: string) => ({
    title,
    place: "p",
    startDate,
    endDate,
  });

  it("puts current entries first, then the latest end date", () => {
    const input = [
      row("old", "2018-01", "2019-06"),
      row("current", "2024-03"),
      row("recent", "2020-01", "2024-02"),
    ];
    expect(byDate(input).map((e) => e.title)).toEqual([
      "current",
      "recent",
      "old",
    ]);
    expect(input.map((e) => e.title)).toEqual(["old", "current", "recent"]);
  });

  it("breaks a tie on end date by the later start", () => {
    const input = [row("long", "2015-01"), row("short", "2023-01")];
    expect(byDate(input).map((e) => e.title)).toEqual(["short", "long"]);
  });

  it("sorts certificates by their issue date", () => {
    const cert = (title: string, issued: string) => ({
      title,
      place: "p",
      startDate: issued,
      single: true,
    });
    expect(
      byDate([cert("a", "2022-05"), cert("b", "2024-01")]).map((e) => e.title),
    ).toEqual(["b", "a"]);
  });
});
