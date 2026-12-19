// Every public page, for specs that sweep the whole site. The 404 is not in
// this list; specs that cover it add it explicitly.
export const PAGES = [
  "/",
  "/projects",
  "/projects/invoice-tracker",
  "/projects/component-library",
  "/projects/api-gateway",
  "/projects/booking-widget",
  "/projects/cli-toolkit",
  "/projects/portfolio-site",
  "/resume",
  "/contact",
  "/terms",
] as const;

/** The three global nav links, as their pages' h1 reads. */
export const NAV = [
  { href: "/projects", label: "Projects", h1: "Projects" },
  { href: "/resume", label: "Résumé", h1: "Résumé" },
  { href: "/contact", label: "Contact", h1: "Let's talk." },
] as const;
