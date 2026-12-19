import { describe, expect, it } from "vitest";
import {
  byOrder,
  fromCertificate,
  fromEducation,
  fromRole,
} from "@/lib/resume";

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
        order: 1,
      }),
    ).toEqual({
      title: "Engineer",
      place: "Acme",
      placeUrl: "https://acme.example",
      startDate: "2024-03",
      endDate: undefined,
      location: "Remote",
      summary: "Did a thing.",
      order: 1,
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
        order: 2,
      }),
    ).toMatchObject({
      title: "BSc Computer Science",
      place: "University",
      startDate: "2017-09",
      endDate: "2021-06",
      summary: undefined,
      order: 2,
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
        order: 1,
      }),
    ).toEqual({
      title: "Cloud Practitioner",
      place: "Cloud Board",
      startDate: "2024-05",
      single: true,
      credentialId: "CP-1",
      credentialUrl: "https://verify.example/CP-1",
      order: 1,
    });
  });
});

describe("byOrder", () => {
  it("puts the lowest order first without changing the input", () => {
    const entry = (order: number) => ({
      title: `t${order}`,
      place: "p",
      startDate: "2020-01",
      order,
    });
    const input = [entry(3), entry(1), entry(2)];
    expect(byOrder(input).map((e) => e.order)).toEqual([1, 2, 3]);
    expect(input.map((e) => e.order)).toEqual([3, 1, 2]);
  });
});
