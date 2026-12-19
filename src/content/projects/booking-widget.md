---
# Shape under test: the title is exactly 60 characters and the summary
# exactly 140, the schema's limits, to test card clamping and heading wrap.
title: "Booking Widget for Small Clinics with Live Availability Sync"
summary: "An embeddable booking widget that lets patients pick a slot from live availability and confirm in two taps, without leaving the clinic site."
order: 4
year: "2023"
role: "Full-stack developer"
projectType: "Embeddable widget"
thumbnail: "../../assets/projects/booking-widget/card.png"
thumbnailAlt: "Booking widget showing a week of appointment slots with three already taken"
phone: "../../assets/projects/booking-widget/phone.png"
phoneAlt: "Booking screen on a phone with Wednesday 17 picked and the 11:00 slot selected"
hero: "../../assets/projects/booking-widget/hero.png"
tags: ["JavaScript", "PHP", "MySQL"]
stack:
  language: ["JavaScript", "PHP 8.1"]
  framework: ["Lit", "Laravel"]
  data: ["MySQL"]
  tooling: ["Vite", "Cypress"]
description: >
  TODO: Patients booked by phone, and the clinic double-booked slots whenever
  two receptionists took calls at the same time. A widget the clinic embeds
  with one script tag. It reads live availability, holds a slot for two
  minutes while the patient confirms, and writes the booking straight into the
  clinic's calendar.
gallery:
  - src: "../../assets/projects/booking-widget/phone.png"
    alt: "Slot picker on a phone with Wednesday 17 and the 11:00 slot selected"
  - src: "../../assets/projects/booking-widget/confirmed-phone.png"
    alt: "Confirmation screen: booked for Wednesday 17 at 11:00 at Cedar Dental"
links:
  live: "https://example.com"
  appStore: "https://apps.apple.com/app/id000000000"
  googlePlay: "https://play.google.com/store/apps/details?id=com.example.booking"
  source: "https://github.com/example/booking-widget"
---
