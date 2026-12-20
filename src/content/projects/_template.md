---
# Template for a new project. Copy this file, rename the copy (the file name
# becomes the address: clinic-booking.md -> /projects/clinic-booking), fill it
# in, and delete any optional line you don't use. Files starting with _ are
# never shown on the site.

title: "Project name" # required, up to 60 characters
summary: "One line about the project." # required, up to 140 characters
order: 7 # required: position on the Projects page, 1 = first, no two the same
featured: false # optional: exactly three projects must be true (shown on Home)
year: "2025" # optional
role: "Solo developer" # optional
projectType: "Web application" # optional: small label above the title

# Images live in src/assets/projects/<project-name>/. PNG or JPG, as large as
# you have; the site resizes them.
thumbnail: "../../assets/projects/project-name/card.png" # required, 16:10
thumbnailAlt: "What the image shows" # required
phone: "../../assets/projects/project-name/phone.png" # optional: portrait phone screenshot (about 1179 x 2556), shows the project as an iPhone
phoneAlt: "What the phone screenshot shows" # required if you use phone
video: "/videos/project-name.mp4" # optional: short muted loop, file goes in public/videos/
hero: "../../assets/projects/project-name/hero.png" # optional: big image on the project page
heroAlt: "What the hero image shows" # optional

tags: ["PHP", "Laravel", "MySQL"] # required: up to 3, shown on the card
stack: # required: leave out any group you don't need
  language: ["PHP 8.3", "JavaScript"]
  framework: ["Laravel 11"]
  data: ["MySQL"]
  tooling: ["Vite"]

# required: indent every line by two spaces; a blank line starts a new paragraph
description: >
  What it is, why it exists, what you built and what came of it.

  A second paragraph if you need one.

gallery: # optional: 2 to 6 images
  - src: "../../assets/projects/project-name/one.png"
    alt: "What it shows"
  - src: "../../assets/projects/project-name/two.png"
    alt: "What it shows"

links: # optional: each line adds a button
  live: "https://example.com"
  source: "https://github.com/Darya-D-H/project-name"
  appStore: "https://apps.apple.com/app/id000000000"
  googlePlay: "https://play.google.com/store/apps/details?id=com.example"

draft: false # optional: true hides it on the live site but keeps it in your preview
---

Optional extra text here appears under the description as "Notes". Delete it
if you don't need it.
