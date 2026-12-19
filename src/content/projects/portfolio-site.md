---
# Shape under test: this site, self-referentially. Its live link points at
# the site itself (the placeholder origin until Phase 7 sets the real one).
title: "This Portfolio"
summary: "The site you are reading: a static Astro build designed against Apple's Human Interface Guidelines, at WCAG 2.2 AA."
order: 6
year: "2026"
role: "Designer and developer"
projectType: "Static website"
thumbnail: "../../assets/projects/portfolio-site/card.png"
thumbnailAlt: "This portfolio's home page with the hero headline and three featured project cards"
phone: "../../assets/projects/portfolio-site/phone.png"
phoneAlt: "This portfolio's Home page on a phone, the signature over the dot grid"
hero: "../../assets/projects/portfolio-site/hero.png"
tags: ["Astro", "TypeScript", "Tailwind CSS"]
stack:
  language: ["TypeScript", "CSS"]
  framework: ["Astro 7", "Tailwind CSS v4"]
  tooling: ["Vitest", "Playwright", "axe-core", "GitHub Actions"]
description: >
  TODO: Show engineering work to recruiters in under three minutes, on a phone
  or a laptop, without the site itself getting in the way. A static site with
  a documented token system, no client framework and three small scripts.
  Every page is checked for accessibility in CI.
gallery:
  - src: "../../assets/projects/portfolio-site/phone.png"
    alt: "Home page on a phone: the dotted signature hero above Selected work"
  - src: "../../assets/projects/portfolio-site/projects-phone.png"
    alt: "Projects page on a phone listing three projects"
  - src: "../../assets/projects/portfolio-site/resume-phone.png"
    alt: "Résumé page on a phone: experience, education and a certificate"
  - src: "../../assets/projects/portfolio-site/menu-phone.png"
    alt: "Mobile menu open with Projects, Résumé and Contact"
links:
  live: "https://example.com"
  source: "https://github.com/Darya-D-H/darya-hig-portfolio"
---
