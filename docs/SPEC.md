# Toolbox Talks — product spec

The decisions made while building the prototype (`prototype/index.html`). The prototype is the reference behavior;
this file is the why. Update both when a decision changes.

## The job
Crews are supposed to get a weekly safety talk and sign in. Today that's a printed sheet on a clipboard, a talk nobody
wants to read, and a stack of paper nobody can find when OSHA or the insurer asks. This app makes the talk quick to
give, easy for any crew to understand, and leaves a signed record the owner can pull up in seconds.

The value customers pay for is the **signed, searchable record**. The talk content is a commodity that gets them to
"complete on day one".

## Platforms
- **Website, iPhone app and Android app from one codebase.** The web app is built as a static site and wrapped with
  Capacitor for the two app stores. Built and tested together from the start.
- **Installable from the browser (built 2026-10-09):** "Add to Home Screen" on iPhone, iPad and Android, "Install" in
  Chrome or Edge on a computer. Opens full screen with the app icon (`src/app/manifest.ts`, placeholder icons from
  `scripts/make-icons.mjs`). The website keeps a copy of the current build on the device (`out/sw.js`, written by
  `scripts/build-sw.mjs` after `next build`), so it opens and moves between screens with no signal; Supabase, map
  and weather requests always go to the network. Off inside the store apps and in `npm run dev`.
- **Phone, tablet and office computer (built 2026-10-09):** the same screens, laid out for the size. Phones and
  tablets held upright: one column with the bottom tab bar (wider on a tablet). 1024px and up (iPad sideways, a
  laptop or office computer): a side menu with the company name and the same tabs, wider pages, Home in two columns
  (the week on the left; jobsite, weather and what's coming on the right), makeup cards side by side in Reports.
  Giving a talk stays one column at tablet width at most, so it reads and signs the same everywhere.
- **Works without signal.** Talks, audio and signatures save on the phone and upload when the connection returns.
- **Phones first.** Big tap targets, readable outdoors, works one-handed on a tailgate.
- **Everything runs locally for free while we build.** Local Supabase on a Mac; no Supabase or Vercel account until
  launch. Note for launch: Vercel's free plan is for non-commercial use; since the app is a static site, any static
  host works.
- **Store accounts when publishing:** Apple developer account ($99/year), Google Play developer account (one-time fee).

## Who uses it
Two separate things describe a person (decided with Joe, 2026-10-09):
- **Job title** (Admin → Job titles): their real job, from a starter list for the company's industry (Roofer, Laborer,
  Foreman, Office...) that the company can add to. Each title is marked **Gives talks** or not; titles that give
  talks, plus each team's lead, appear in "Presented by". Someone with no title is a **Team member** and signs only.
- **App role** (Admin → App access), only for people who sign in:
  - **Owner**: everything, including who is an owner or admin. A company always keeps at least one owner.
  - **Admin**: setup, people, plan, reports, safety log, safety profile. Can't make or change owners and admins.
  - **Presenter**: gives talks and daily plans; sees records and the plan.
  - **Office**: sees reports and records and works the issues list; doesn't give talks or change setup.
  - **Employee**: sees only their own talk history (linked to their name on the roster). Nothing else of the company.
- **My record (built, migration 0038):** everyone who signs in sees their own record (Home → My record; an employee's
  Home shows it too): weeks closed, weeks in a row, what they owe and by when, worked out by the same rules as Reports
  (a week they presented and signed as presenter counts). Staff also see what they did: talks saved, inspections,
  issues raised and fixed. Only that person sees it; no rankings or leaderboards. Admins see everyone in Reports.
- **Team member** (anyone on the roster): listens and signs on the presenter's phone. No account needed.
- **Joining:** an admin invites an email with an app role (employees also pick their roster name). The person signs
  in with that email (emailed code, so the address is proven) and is added automatically. The app sends no invite email (the weekly office summary is the only email it sends).
- **Words:** one person is a "team member"; a group is a "team" (the old "crew"). Talk text keeps its own wording.

## Company-neutral, multi-company
Any company in any of the supported industries can sign up. Each company's data is fully separate. Roman Roofing is
customer #1, not a special case.

## Talk library
- Rewritten from free federal OSHA material: shorter, plainer, less dry. Each talk is a hook, two or three short
  sections, and one question to ask the crew. About 4–6 minutes read aloud.
- **Trades that borrow a library get their own talks first (2026-10-09).** Roofing, Electrical, Plumbing & HVAC, Solar and
  Demolition also get every construction talk, but their 52-week plan now leads with the talks tagged for the trade
  and the Every-job set, then the rest of construction. Roofing's tag set: fall protection, ladders, low-slope and
  steep roofs, roof brackets, skylights, harness, rescue, scaffolds, falling objects, debris chutes, GFCIs, power
  lines, nail guns, torch-down, silica, eye protection, hand tools, asbestos, housekeeping, kettles, hoists, sun.
  A Florida roofer's first year has no trenching or confined-space weeks. New talk: **Roof Brackets and Roof Jacks**
  (1926.452(h), 1926.451(b)(1) and (f)(3), residential fall protection guidance; Spanish draft).
- **Library rule (Joe, 2026-10-10): no talk for the sake of a bigger library.** Each new talk covers something new and
  ties back to a regulated item the app tracks (a training card, a yearly-rule reminder, a safety log entry). Overlap
  between talks a crew sees is cut, not kept. Pass of 2026-10-10 (roofing and construction):
  - New, each tied to a tracked card: **Rotten and Weak Roof Decking** (1926.501(a)(2); fall protection card),
    **Telehandlers and Rough-Terrain Forklifts** (1926.602(c)-(d), 1910.178(l); forklift card), **Boom Trucks and
    Crane Deliveries to the Roof** (1926.1400(c)(17), 1926.1419, 1926.1428; crane card), **Pre-1978 Homes: Lead-Safe
    Work** (EPA 40 CFR 745 subparts E-F; EPA lead-safe renovator card; applies only when painted surfaces are
    disturbed). Weeks 12-15 of a roofing plan. Spanish drafts.
  - **Fall Protection** is now **Fall Protection and Guardrails** (the 6-foot rule plus 1926.502(b) guardrail specs);
    its harness and hole-cover parts were already in the Harness and Skylights talks.
  - **Debris Chutes** lost its "clean as you go" section (it was Housekeeping). **Temporary Power** is tagged for
    electricians only; other crews get GFCIs and cords from "Electrical: GFCIs, Cords and Tools".
  - With four more roofing talks, hearing protection and OSHA lead move to a roofing company's second year.
- **Check licensing on every source.** Federal OSHA material is generally public domain. Many "free" talk libraries
  online are copyrighted and can't be repackaged.
- **Industries (18):** Construction, plus the trades that also get every construction talk (Roofing, Electrical,
  Plumbing & HVAC, Solar, Demolition & site work) · Manufacturing · Warehouse · Trucking · Agriculture · Landscaping &
  tree care · Oil & gas · Utilities & telecom · Healthcare · Retail · Restaurants & food service · Hotels, janitorial &
  facilities · Auto repair & fleet. Each industry has its own talks, shares the talks that fit it (a talk lists every
  industry it serves), and gets the **"Every job"** set shown to everyone (heat, cold, fatigue and sleep,
  slips/trips/falls, PPE, emergencies, storm prep, and the rest).
- **Where a topic has no OSHA rule** (vehicle lifts, patient handling, late-night retail, crowds), the talk says so and
  rests on OSHA or NIOSH guidance. Other agencies' rules are named plainly (EPA pesticides and refrigerants, DOT cargo
  securement).
- **Target size:** 25–30 talks per industry so a topic comes up once or twice a year, not every few months. Use the
  Roman Roofing 52-week calendar as a topic checklist for construction (topics only; nothing Roman-specific ships).
- Talks are versioned content. A record stores the exact version that was read.

## The 52-week plan
- One talk per week (or per 2- or 4-week talk period, see Scheduling below), per company, with a **Week 1 start
  date** set in Admin. Weeks start Monday.
- **Timed to local weather by ZIP code.** Long heat season in hot states, no cold-weather talks in South/Southwest
  Florida, Hawaii or Puerto Rico, hurricane prep before and during storm season only in hurricane states.
- **Each week's talk is locked.** Every crew gives the same talk that week, as many times a day or week as needed
  (several crews, several shifts). There is no "give a different talk" button.
- Admin → **Talks** picks which talks the plan draws from: the industry's talks and the Every-job set by default;
  an admin can drop talks or add ones from other industries. A new pick list starts next Monday, so weeks already
  planned keep their talks (the database refuses to change a list that has started).
- Admin → **Plan** can swap a week's talk **until someone gives it** or the week is over; after that the week is
  locked. The database enforces the lock (`plan_overrides` trigger), not just the app.
- **Makeups.** Someone who missed a week (off, sick, new hire, no work) gets that week's talk later through
  **Home → Make up a missed week**. The admin sets how far back (Company → "Missed talks can be made up for", default
  4 weeks).
  - A makeup is **never back-dated**: it keeps its real date, time, week and GPS.
  - It also stores **which week it makes up** and a **required reason** (quick pick + note; "Other" needs a note).
  - It counts toward the week it makes up, and is always shown as a makeup, so reports can grade on-time vs. late.
  - A makeup doesn't lock the week it was held in.
- **Who still needs it.** On the roster step, "Everyone who hasn't had this week's talk" (or "…still needs Week N" for
  a makeup) lists active people with no signature for that week, on time or by makeup. Absent and not-signed people
  still need it.


## Safety log and "Since last talk" (2026-10-08)
- Admin → **Safety log** records inspections, walk-arounds, citations, incidents and near misses: date, jobsite (or
  company-wide), a title, kind-specific fields, admin-only details, and a PDF or photos (private, admins only).
- Each has a short **crew summary**. It's a draft until an admin approves it, and once approved it never changes
  (a new wording is a new entry). The app blocks approving a summary that names someone on the roster or says
  "compliant" / "passed". Citations are read as *alleged* with their case status until final.
- Findings go on the crew **issues** list, linked to their event. Nothing is deleted; an entry can be withdrawn from
  future talks with a reason.
- When a company turns it on, each talk (not makeups) gets a **"Since last talk"** section: the approved summaries
  for that jobsite (plus company-wide ones) since its last talk, or the last 30/60/90 days. The presenter reads each
  and checks "Reviewed with the crew"; reading can't finish until all are checked. With nothing logged it says so.
  Offline, it says the log couldn't be loaded. The record and PDF keep exactly what was read and when each was
  checked. Washington's construction meeting rule asks for this review (WAC 296-155-110).
- **Not built (waiting on Joe):** AI-drafted summaries. The table already has `summary_source` ('typed' / 'ai'); an
  AI draft would still need the same approval.

## Scheduling and cadence (decided with Joe, 2026-10-07)
- **Talk picks:** built (Admin → Talks, above).
- **Cadence:** built for the whole company (Admin → Plan → How often): every week (default), every 2 weeks, or every
  4 weeks ("monthly": 13 talks a year, never more than a month apart). Each entry in the plan is then a talk period
  keyed by its first Monday; makeups, reports, Home and the database lock all work per period. A change starts when
  the current period ends and is kept once it starts, so past periods never re-shape. The app warns when a cadence is
  less often than a checked state rule (Washington construction weekly, California construction every 10 working
  days, Oregon construction monthly). Every state plan covering private employers was checked (2026-10-11); no other
  state sets a crew-meeting frequency a 1, 2 or 4 week cadence could miss. Committee-only rules (North Carolina and
  Tennessee, triggered by a high experience mod) aren't crew-talk rules and aren't warned about. Some states were
  only partly checked (docs/claims-and-evidence.md). **Override per crew or jobsite: not built yet** (needs a plan per crew).
- **Daily tailgate talks:** separate records that count on their own; the weekly (or slower) talk stays the main
  record and its grading doesn't change. Not built yet.
- **Who changes the plan:** office admins only. Crew leads give the talk that's scheduled.
- **Required repeats:** talks a company must repeat (for example yearly) come back on schedule. Not built yet.
## Languages and read-aloud
- Language toggle on every talk. English and Spanish first; Portuguese, Haitian Creole, Vietnamese and Chinese next.
- **Read-aloud** so the presenter doesn't need to speak the crew's language. Each line highlights as it's read.
- Translations ship as `draft` until a native speaker who knows jobsite safety marks them `reviewed`.

## Voice
- **Plan:** pre-generate one audio file per talk per language and store it. The app plays the file; nothing is
  generated on the phone. A one-time cost per talk version, not per play.
- **Engines, free for now:** Kokoro for English and Spanish (Apache 2.0; compare its 3 Spanish voices against Piper's
  Mexican Spanish before choosing). Piper for Vietnamese, and as backup for Portuguese and Chinese (Kokoro also has
  Brazilian Portuguese and Mandarin). **No free voice exists for Haitian Creole**: paid service or human recording.
- Upgrade the main English and Spanish voices to a paid service (e.g. ElevenLabs) once there's revenue. Only the audio
  files change, not the app.
- The phone's built-in voice stays as the offline fallback.
- **Built (migration 0035, 2026-10-10):** recordings are made per line, named by a fingerprint of the exact words, the
  language and the voice, so rewording a talk only needs its changed lines recorded and nothing stale can play. The
  talk screen plays a recording when there is one and the phone's voice for anything else (site notes, today's heat
  index, "Since last talk", draft translations), with the same line highlighting. Opening a talk with signal saves its
  recordings on the phone for later. Recordings are made on a computer (`scripts/voice/README.md`: list, record with
  Kokoro, upload); the tools refuse any voice not marked "Yes" in `docs/voice-licenses.md`. English uses af_heart;
  Spanish ef_dora, recorded only for reviewed translations. The library audio lives in a public, read-only bucket
  (no company data in it). Company-written talks use the phone's voice.
- **Every voice is license-checked first.** See `docs/voice-licenses.md`.

## Company admin
- **Company info:** name, license numbers (one per line), address, phone, email/website, Week 1 date.
  All of it prints on every PDF.
- **Roles that can present:** Owner, Safety Manager, Superintendent, Supervisor, Foreman, Team Lead, editable.
  "Crew member" is fixed and signs only.
- **Teams:** name + team lead.
- **People:** name, role, team. Later: employee ID, phone, preferred language.
- **Excel / CSV import for people:**
  - Downloadable template: Name, Role, Team, Employee ID, Phone, Preferred language.
  - Preview before saving that flags problems (missing name, duplicate, unknown team or role).
  - Unknown teams/roles created after the admin confirms.
  - Employee ID matches existing people, so re-uploading updates instead of duplicating.
  - Accepts `.xlsx` and `.csv`.

## Look and company colors (built)
- **Default look, "Momentum" (2026-10-09, Joe ranked the directions B, then C, then A):** dark-first. Near-black
  page #0E1116, cards #171C23, text #F2F4F7, one bright green #3DDC97 for brand, buttons and done, warm gold #FFC24B for
  caution and the streak, soft red #FF6B6B for missed. Titles and big numbers in Archivo (bundled, heavy weights);
  everything else in the phone's own font (Inter off Apple devices). The one main action on a screen is a large pill
  ("Start this talk"). Reads well outdoors and in any workplace.
- **Home hero:** a ring that closes as people on staff sign this period's talk (same count as the team chips), and the
  streak: talk periods in a row with a talk given in that period (`talkStreak`, up to a year back, never before the
  program start). A row of dots shows the last 8 periods: gold = held, red = missed, dashed = this period not held yet.
  A makeup given later doesn't repair the streak, and missed periods in the last year are counted in red. Honest
  status: nothing is hidden to keep a streak.
- **Saved screen:** a check draws itself; when every person on the roster signed and the presenter signed, it turns
  green, says "Everyone signed" and the phone buzzes. Anything flagged (not signed or absent) gets the plain grey check
  and the flagged count, as before. Animations are off for people who ask for reduced motion.
- **Earlier looks kept as presets:** Clarity (A: the apple.com-inspired light look, #F5F5F7 page, #0071E3 blue, white
  cards), Field (C's colors: charcoal and safety orange), Ledger, Signal (the ANSI Z535 / ISO 3864 safety-sign
  colors), Harbor, Graphite. No Apple names, logos, images or fonts are copied.
- **Light by day, dark at night (Joe, 2026-10-09):** the default is now **Paper**: deep forest #1F4D3A on warm tan
  (page #E9E7DF, cards #F6F5F0, text #1E2422), like the logo board. A phone in dark mode gets **Momentum**, the
  default's designed night version (green-black page, bright green #3DDC97, gold streaks), including its status
  colors. The phone's status bar follows (tan by day, green-black at night). Momentum stays a preset for companies
  that want dark all the time.
- **Brand pass (2026-10-09, after the look book):** Momentum's page and cards take a green-black tint that matches the
  brand charcoal (#111613 / #1A211D). The signature line (bar and dot) sits under every page title and on the signing
  pad (the dot fills in green once signed; it is drawn over the pad, never into the saved signature). New light
  preset **Paper**: deep forest on warm off-white, the brand's own light look. PDFs print the company's brand color
  darkened until it reads on white (`printBrand`), and each signed line ends in a small brand-colored dot; the printed
  status beside it stays the record.
- **Admin → Brand:** an admin can change any of the eight colors (brand, buttons, done, caution, missed, background,
  cards, text) with a color picker or an exact hex code, or start from a preset (Paper, Momentum, Clarity, Field, Ledger, Signal, Harbor, Graphite).
  The whole app changes live while trying colors; nothing is saved until "Save colors"; leaving the tab puts the
  saved colors back. "Back to default" returns to Paper.
- **Checks, not blocks:** plain-language warnings when a choice makes text hard to read (WCAG contrast) or makes
  two meanings look alike (done vs missed, buttons vs missed). They warn; the admin can still save.
- Saved per company (`companies.theme`, only the changed colors), seen by everyone in that company, remembered on
  the phone so the app opens in the right colors offline. The PDF header band uses the brand color; the PDF's
  status colors and content don't change with it.
- Phone dark mode: a dark theme (like Momentum) stays as it is. A light theme gets a dark page, cards and text, with its
  brand lifted toward white until it reads as link text (4.5:1) and its buttons until they stand out (3:1), worked out
  in `src/core/theme.ts` (`darkVersion`).
- Saved colors are only the ones changed from the default, so a company that changed one color under Clarity now sees
  it on Momentum. Admin → Brand shows any readability warning that causes; picking a preset sets all eight.

- **Polish pass (2026-10-10, "I like what we have, just want it better").** One bold element per screen: Home's talk of
  the week leads, with a band in the brand color (a deep tint of it at night), the week number large, the year's
  progress, the title and the signature line. Everything else quieter: cards get a crisp hairline edge and a soft
  lift; notices carry an icon for their kind (info, done, needs attention, error); the current tab sits on a soft pill;
  the streak is Done green (amber stays "needs attention"); "Coming up" shows week badges; profile rate tiles get a
  meter. Company colors drive all of it.
  Second pass: giving a talk shows its three steps by name (Read, Who's here, Sign; done steps ticked); the talk text
  reads like a card from a binder (larger hook, green section headings with a rule, round markers, the crew question
  set apart at the end; code and minutes under the title); "Read it out loud" has a speaker icon. Records rows lead with
  the day held as a date tile and show an attendance bar: signed, not signed and absent each in their own color.
  Third pass: people show an initials badge on the roster and the signing screen ("Pass the phone to" with a large
  badge, so a crew member finds their own name fast); what they're signing for sits in its own panel. Reports leads with
  the sign-in rate as the headline card (large number, change as a green or red pill, rounder status bar), then the
  makeups (time left as a pill, amber when 7 days or fewer); the profile link has an icon; the folded sections are
  cards with a chevron and the charts inside them sit flat.
## Jobsites and the office
- Talks can happen on a jobsite **or at the office or shop**. Each place is marked Jobsite or Office or shop. Where a
  talk happened is recorded, never flagged: no place is "wrong".
- Admin → **Jobsites**: name, kind, address, and a GPS point captured by tapping **Use my location** while standing on site
  (or **Pin to my location** later). Jobsites are deactivated, never deleted, so past records keep them.
- Home → **Jobsite**: pick from the list, or **Find nearest** uses GPS to pick the closest jobsite. Within about
  400 m (1,300 ft) it selects it; farther away it names the closest and how far, and asks instead of assuming.
- Sites without a GPS point are never guessed at.
- Later: turn a typed address into a map point automatically (needs a geocoding service; not chosen yet), and log
  the presenter's GPS on each saved talk as extra proof of where it happened.

## App frame (built)
- **Bottom tab bar:** Home · Talk · Records, plus Reports · Admin for owners and admins. Hidden while giving a talk.
  On a big screen the same tabs are a side menu instead.
- **Header pill** when offline or when talks are waiting to upload.
- **Home** shows this week by crew ("Crew A ✓ 4/4 · Crew B 3/5"), how many person-weeks need a makeup, and for a new
  company a getting-started checklist (people → crews → place → first talk).
- **Feedback:** a short message after every change, with **Undo** for removing a person or place; skeleton
  placeholders while loading; a small vibration on signing where the phone supports it.
- **Admin → People:** search, grouped by crew, tap a person to edit in a slide-up panel. Admin sections are wrapping
  chips so none run off the screen.
- **Records** grouped by week, with a crew filter and "only flagged".
- **Reading:** play and "Done reading" stay pinned at the bottom; A− / A+ text size, remembered on the phone.

## Jobsite tools (built)
- **Spreadsheet import (Admin → People → Import):** .xlsx or .csv; headers matched loosely (Name / Full name,
  Role / Position, Team / Crew, Employee ID / Emp ID, Phone, Language). A preview shows add / update / skip per row
  with reasons; new crews and roles are listed and created on import. Re-importing updates people matched by
  Employee ID (or by name when there's no ID) and brings back removed people. Template download included.
- **Today's site notes:** optional line or two on the Read screen, read to the crew (and read aloud), saved on the
  record and the PDF.
- **Heat:** today's forecast for the chosen jobsite (GPS point) or the phone's location, from the National Weather
  Service hourly forecast (free, no key, US only). Heat index by the NWS formula; levels per the NWS chart. From 91°F
  ("extreme caution") Home shows a warning and every talk that day gets a short heat reminder added (not the heat
  talk itself). The record stores the max heat index, level, whether the reminder was read, and the exact reminder
  text; the PDF prints it. Checked once per site per few hours and kept on the phone for the day.
- **Live jobsite weather (Home):** heat index, rain chance, wind and thunderstorms for the rest of the work day
  (tomorrow's after 7 PM), plus the National Weather Service's active alerts for that spot (warnings first, red).
  Refreshes every 15 minutes while the app is open, when it comes back on screen and when signal returns, with a
  manual refresh; shows the last check and its time when offline. Plain notes for the crew, worded for where the
  crew works (Admin → Company → "Where the crew works"; until picked, the industry decides: Construction = inside and
  outside, Agriculture = outside, Warehouse and Manufacturing = inside). Companies with crews in both set it per
  jobsite (Admin → Jobsites); a jobsite left unset follows the company. Every note says only what OSHA material says
  and links its source under it: thunder from the OSHA/NOAA lightning fact sheet (go indoors, enclosed building or
  hard-topped vehicle, wait 30 minutes after the last thunder); high wind from 1926.451(f)(12) and 1926.1417(a);
  windy from 1926.250(a)(1) or 1910.176(b); rain from 1926.451(f)(8) and 1926.404(b)(1), or 1910.22(a)(2) and
  1910.178(n)(8) inside; the heat line links OSHA's heat page. Wording is content (src/content/weather-notes.ts,
  versioned). Same weather gives the same notes in every setting: only the wording changes, nothing is dropped.
  Information only: the app never says a site is safe or unsafe to work; the crew lead decides.
  Looks like a weather app: an animated sky matching the forecast and time of day (sun, drifting clouds, rain,
  lightning flashes, fog, stars), the temperature and the work day's high/low, then hour by hour (sky icon, temp,
  rain-chance bar, wind arrow and speed). All drawn in the app (no extra downloads); animation stops for people who
  turn on reduced motion. The sky is layered: soft shaded clouds that keep crossing (faster in wind), rain at two
  depths that leans with the wind, branching lightning that lights the sky on an irregular rhythm, gust lines and
  blowing debris on windy days, heat shimmer on dangerous-heat days. The sky follows the jobsite's own sunrise and
  sunset (worked out on the phone, no lookup): a low orange sun and warm glow at dawn and dusk, stars and moon at night.
- **Day in one sentence:** under the sky, a plain-English line built from the hourly forecast, e.g. "Thunderstorms
  likely from 2 PM, clearing by 6 PM. Heat index up to 109° around 1 PM. Wind up to 25 mph around 2 PM." or "Dry
  through the work day." Times are the jobsite's local time.
- **Hour by hour (tap "Show hourly"; opens and closes like the radar, remembered on that phone):** sky icon, rain chance, a temperature curve with each hour's temperature, "feels" when the heat
  index runs 3°+ higher, a rain-chance bar and a wind arrow. Sunrise and sunset sit where they fall. Tap an hour for
  its details (feels like and heat level, humidity, rain chance, wind).
- **Full forecast (tap the sky or "Full forecast"):** a full-screen view with a taller sky, warnings with the weather
  service's own instructions, the day sentence, the hour strip, a larger radar, the work-day numbers, sunrise, sunset
  and daylight, and the crew notes. Back or Escape closes it.
- **Radar map (tap "Show radar"):** a street map centered on the jobsite with rain radar playing on top, pausing on
  the latest scan. Choose how far back: 1 hour (a frame every 5 minutes, the default), 3 hours (every 15) or 6 hours
  (every 30); each loop is 13 frames so a longer loop costs no more data, and the choice is remembered on the phone, pause and tap-a-time, zoom in and out, a
  light-to-heavy rain scale and the jobsite pin. Opens on a tap because it loads map pictures; once opened it stays
  open on that phone. Street map: OpenStreetMap (free with attribution, fine for testing; switch to a paid map
  provider before selling, one line in `src/lib/radar.ts`). Radar: NWS NEXRAD mosaic tiles from the Iowa
  Environmental Mesonet (named layers for the last 50 minutes, its 5-minute archive by UTC time for older scans). With no signal it says the map needs signal. Active warnings and watches are drawn on the
  map as their outlines from the weather service (red and pulsing for a warning that triggers the red border, amber
  dashed otherwise) and named in the legend; the radar button shows a "Warning area" chip when one is drawn. Frame
  labels show the scan's clock time when the radar source reports it, otherwise "N min earlier".
- **Attention border, only on unusual days:** red and gently pulsing for a weather service warning, high wind
  (35+ mph) or extreme heat danger (heat index 125°+); amber and steady for thunderstorms, windy (25+ mph) or heat
  danger (103°+). A pill in the sky says why (a warning shows in its own red banner instead). An ordinary hot or
  rainy day gets no border, so the border keeps meaning something.
- **Signing statement:** before the pad takes ink, each crew member taps "By signing, I confirm I attended this
  talk." (in the language read, with English under it). The record saves the exact statement and its version
  (talk_records.signing_statement) and each signer's tap time (talk_attendees.confirmed_at); the PDF prints the
  statement above the sign-in sheet and "statement tapped" under each signer's time. Unticking it clears that
  signature. This shows each person's intent to sign on the record itself (see docs/claims-and-evidence.md).
- **Crew-raised issues:** on the review screen before saving, the presenter logs what the crew raised. Each gets an
  owner (presenter by default) and a fix-by date (a week out). They upload with the talk (same offline outbox,
  one transaction). Records → Issues lists open (overdue first) and fixed; tap to reassign, change the date, or mark
  fixed with a note (Undo). What was raised never changes; nothing is deleted. Shown on the record, its PDF ("status
  when printed"), Home and Reports (raised, open/overdue, average days to fix).
- **Reminders (phone app only):** a per-phone switch on Home, offered once in a card near the top ("Get a reminder on
  talk day?"; "Not now" stops the offer). The phone schedules its own notifications, no server, works offline:
  - **Talk day:** each phone picks the day (Monday to Saturday) and time its crew holds the talk; Monday 6:30 AM until
    changed. The talk reminder comes then, for this period and the next two, so a phone that isn't opened for a couple
    of weeks still gets them.
  - **Not done yet:** three days after the talk day at noon, Friday noon at the latest (a Friday or Saturday crew: the
    same day at 3 PM), if this phone's usual crew hasn't had it.
  - Next morning when makeups run out within 7 days; 6:45 AM for inspections due.
  - **Tap to start:** tapping a talk reminder opens the app on that talk (resumes the one in progress, or starts this
    period's talk). Makeups open Home; inspections open Inspections. Works when the app was closed.
  - Rescheduled every time Home opens. If the phone's notifications are off, Home says to turn them on in Settings.
  The office's weekly email is separate (migration 0056).
- **Saved on the phone, for real (phone app, 2026-12-07):** talks waiting for signal (with signatures and photos), the
  talk in progress, trainer cards, hazard reports and inspections are kept in a file in the app's own folder as well as
  in the web view's storage (`src/lib/deviceStore.ts`). The phone can clear web-view storage when it runs low on space,
  and it holds only about 5 MB; the file has neither problem. The file is excluded from iCloud backup (signatures are
  private). **To do when `android/` is generated:** exclude `device-store/` from Android Auto Backup the same way.
  On the website the browser is asked to keep the site's storage (`navigator.storage.persist`).

## Running a talk (built)
- **Home → Start this talk** opens this week's talk (locked for the week). **Make up a missed week** picks a past week
  inside the admin's limit and a reason, then runs that week's talk. The picker shows who still owes each week and
  pre-selects the week when only one is owed; the roster is set to those people. A talk in progress is saved on the phone after every tap; Home shows **Resume**.
- **Read:** language buttons (English, Spanish; others "soon"), **Read it out loud** with each line highlighted,
  a note when the translation isn't reviewed yet.
- **Who's here:** presenter (anyone with a role other than crew member), team (or all teams, or everyone who still
  needs this week's talk), where (jobsite or office), roster
  (team lead first, everyone checked; uncheck who's absent), walk-ins. A GPS point is taken quietly if allowed.
- **Sign, one person at a time:** presenter first, then each person here gets a full screen with their name and a
  big pad. **Next** (enabled once signed) goes to the next person who hasn't signed; **Isn't here** marks them
  absent (with Undo); **Skip** leaves them for later. A **review** screen lists everyone, tap anyone to sign; saving
  with anyone unsigned names them and flags them.
- **Remembered setup:** the last presenter, crew and place used on this phone are filled in for the next talk.
- **Saved:** goes into the phone's outbox first, then uploads. With no signal it says "saved on this phone" and
  uploads automatically when the phone is back online (Home and Records also have **Upload now**).
- **Records:** list (waiting + saved) with signed counts and flags; tap for the full record: details, sign-in
  sheet with signatures, presenter signature, and the talk text that was read. Records can't be edited.

## Running a talk (original plan)
1. **Pick the talk** (this week's scheduled one is on top).
2. **Read it** in the chosen language, or press play.
3. **Who's here:** choose the presenter (dropdown of everyone who can present), the team, and the jobsite. The team's
   roster loads, team lead first. Uncheck anyone who isn't there. Add walk-ins not on the roster.
4. **Sign:** presenter signs first, then each person present. If anyone hasn't signed, the app names them before
   saving; saving anyway flags them as **Not signed**.

Every roster person ends as **Signed**, **Not signed**, or **Absent**.

## The PDF record
- Company header: name, address, phone/email, license numbers.
- "Week N of 52 · week of <dates> · Scheduled talk", or for a makeup: "Makeup for the week of <dates> · <reason>" with
  the real date it was given.
- Date and time, where (jobsite or office), team, team lead, presented by (name and role), language, industry, GPS.
- Attendance summary with flagged count.
- The full talk content that was read.
- Sign-in sheet headed with week, talk, date and team: name and role, status, signature image, date and time signed.
  Flagged rows shaded.
- "Talk delivered by" block with the presenter's signature.
- Walk-ins show "Not on roster · <their company>" when the company was given.
- The crew photo, when one was taken, with the date and time it was taken.
- Footer on every page: record ID, page number, "Documents a safety meeting. Does not by itself certify OSHA
  compliance."
- File name: `Week 06 - Toolbox Talk - <talk> - <date>.pdf`.
- **Built:** Records → a record → **Download PDF** (share sheet on phones, download on computers). Every signature
  line, including the presenter's, carries the full date and time signed with the time zone. GPS at time of talk
  is listed when it was captured.
- The PDF is regenerated from the saved record each time, so it matches what was signed. Company header details come
  from the company's current info (not yet snapshotted per record).
- Later: save a copy to the company's account automatically so the presenter doesn't have to send it.

## Signatures, crew photo and walk-ins (built)
- **Signatures live in private storage, not in the record.** Each talk has its own folder
  (`<company>/<talk>/presenter.png`, `sig-N.png`, `photo.jpg`) in the private `talk-files` bucket. Only members of
  that company can add or read files there; nothing can be replaced or deleted. The record points at its files, and
  the database refuses a record that points outside its own folder or at a file that was never uploaded. Screens and
  the PDF read them through one-minute signed links. Records saved before this keep their inline signatures.
- **Offline still works:** signatures and the photo stay on the phone with the talk until there's signal; then the
  files upload first and the record second. Retrying is safe (fixed file names, one record per talk).
- **Crew photo (optional):** on the review screen, "Take a crew photo". Shrunk on the phone (longest side 1280 px,
  JPEG, hidden photo metadata dropped), with retake and remove. Shows on the record and the PDF with its time.
- **Paper sign-in sheet (optional, migration 0017):** on the review screen, "Add a photo of a paper sheet", for when
  the phone can't go around (dead battery, someone who won't sign on a phone). Kept larger (2000 px) so handwriting
  stays readable, saved as `sheet.jpg` in the talk's folder, shown on the record and the PDF. **It never changes a
  status:** anyone who didn't sign on the phone is still Not signed, and the record and PDF say so next to the photo.
- **Walk-ins:** name plus an optional company (a sub, a supplier). Companies used before are suggested. Shown on the
  roster, record and PDF. Walk-ins don't count toward the sign-in rate (they aren't on staff).
- **Late arrivals:** "+ Someone arrived late" on the review screen adds a walk-in and goes straight to their signing
  turn, without going back to Who's here.

## Jobsite QR stickers (built)
- **Admin → Jobsites → QR sticker** makes a one-page PDF to print and post at the site: a QR code, the jobsite name and
  address, and the company name. The code holds only a link: `<app web address>/?site=<jobsite id>`.
- **Scanning** it with the presenter's phone camera opens the app with that jobsite picked for today's talk. It's
  picked only if the jobsite belongs to the company the person is signed in to; otherwise the app says so. A scan
  made while signed out is held through sign-in (this browser tab only). Crews never scan or sign in.
- The app's web address comes from `NEXT_PUBLIC_APP_URL` (set once the website is live); the phone apps run from an
  app-only address a camera can't open, so stickers are made from the website. Opening the app itself from a scan
  (universal links) comes with the native apps.

## Admin reports (built)
**Home → Reports** (owners and admins).
- **Sign-in rate** (was "compliance score"): everyone on staff signs each week's talk. Score = people-weeks signed (on time or made up) ÷
  people-weeks expected, over weeks that are over. Shown next to it: the on-time rate, so makeups never hide lateness.
- **Every person, every week, ends in one state:**
  - **On time:** signed that week's talk.
  - **Made up:** signed later in a makeup. It **closes** the week (counts toward the score) and **stays marked**
    with the date given and the reason.
  - **Open:** not signed yet, still inside the makeup limit. Shows the make-up-by date.
  - **Missed:** past the makeup limit. Stays against the score for good.
  - **Due this week:** this week isn't over, so it's shown but not scored yet.
- Absent and not-signed both mean "hasn't had it". A presenter who signed as presenter has had it.
- **Who is expected:** people on staff that week, from when they were added to when they were deactivated
  (`people.deactivated_at`, stamped by the database). Deactivated people still count for the weeks they worked.
- Zero talks in a week means everyone on staff is open or missed, never "fine".
- Filters: 4 / 12 / 26 weeks / this plan year; all teams, one team, or no team (team as of today).
- **Needs a makeup:** one card per week that people still owe, soonest deadline first, with their names and days left,
  and **Give this makeup now**: it opens the makeup already pointed at that week and those people, so the presenter
  only picks a reason, reads, and collects signatures. The week drill-down has the same button.
- **Change:** last 4 finished weeks vs the 4 before, in points (fewer when the range is short).
- **Trend chart** (shown from the first finished week): compliance and on-time rate per finished week; the shaded gap between the lines is makeups.
  Hover, tap or arrow keys show both values for a week.
- **Needs a makeup:** everyone who still owes a past week, soonest deadline first, with days left (7 or fewer
  highlighted).
- **By team grid:** team × week squares with each score, shaded 95%+ / 80–94% / under 80% (display bands, not a
  standard). This week shows signed-so-far with a dashed outline. Tap a square for the counts.
- **Why weeks were made up:** people-weeks closed by makeup, grouped by reason, with average days late.
- **By week:** score bar per week; tap for who's open (make up by date), missed, made up (date + reason), on time,
  and the talks given that week (makeups tagged).
- **By person:** on time, made up, open, missed and score; "only people with open or missed weeks" switch.
- **Flags on sign-in sheets:** recent not-signed / absent rows, each linking to its record.
- **CSV export:** one row per person per week: week, week #, talk, person, team, status, signed on, makeup reason,
  record ID.
- Reports carry the same no-compliance-claim note as the PDF.

- **Compare teams and jobsites (built):** Reports → "Compare teams and jobsites" adds up the same weeks and talks side
  by side. Teams (as of today): people on staff, weeks closed, on time, missed, still to make up. Jobsites: talks held
  there, sign-in rate (signed of those there; absent people don't count against it), not signed, phone signatures
  flagged for location, open issues raised there. Sorted by name, never ranked; any gap is colored.

## Not yet decided
- Pricing (per company per month vs per crew).
- Whether RomanOS reads records from this app through an API (later, only if useful; no shared code).
- Moving the repo from Joe's personal GitHub account to a company organization.

## Daily pre-task plans (built, migration 0018)
- **What:** a short plan the crew makes together before work, separate from the weekly toolbox talk. GCs commonly
  require a daily pre-task plan alongside a weekly talk; OSHA's construction safety-program guidance recommends daily
  planning meetings (OSHA 3886). Off until an admin turns it on (Admin → Company → Daily pre-task plans).
- **Flow:** Home → "Start today's pre-task plan" → plan the day (tasks; hazards and controls, with suggested starting
  points to edit; PPE; permits; equipment; meeting point and emergency plan, remembered per jobsite; other work
  nearby) → who's here → everyone signs a daily statement (versioned, in the language picked, English under it) →
  saved. Hot days add the heat reminder, saved with the plan.
- **Equipment reminders** (scaffold, trench, crane, aerial lift, forklift, harness) show what the rule asks someone to
  check, with the cite (1926.451(f)(3), 1926.651(k)(1), 1926.1412(d)(1), 1926.453(b)(2)(i), 1910.178(q)(7),
  1926.502(d)(21)). The record keeps the foreman's answer ("checked by ___" or "not used today"). The app never says
  an inspection happened or that anyone complies.
- **Records:** saved through the same pipeline as weekly talks (roster, private signature files, offline outbox, PDF,
  append-only), as `record_kind = 'daily'` with the structured plan in `pretask`. A daily plan has no week, can't be
  a makeup, never locks or fills the weekly talk, and never counts toward the sign-in rate. Records list tags it
  "Daily plan"; the PDF says "Daily plan · separate from the weekly toolbox talk".
- **Reports:** "Daily pre-task plans" shows days with a plan per crew: a count, not a rate, because the app doesn't
  know which days were worked yet (a "worked today" signal is a later item).

## Repeat talks and yearly-rule reminders (built, migration 0019)
- **Admin → Plan → Repeat talks:** pick a talk and "every 3 months", "every 6 months" or "every year". The plan puts
  it in the first open week of each block (counted from when the repeat starts); the rotation carries on after it;
  an admin's swap of that week moves the repeat to the next open week. Changes start next week and are kept once
  their week starts (`company_repeats`, same lock as talk lists and cadences). "Stop" adds an "off" row from next
  week.
- **Rule reminders** (`src/content/repeats.ts`, versioned content): talks that touch a rule with a fixed schedule show
  a caution note on the Read screen and in the picker: who it applies to, what the rule asks and how often, the cite,
  and either "This talk can help cover it" (extinguisher education only) or "This talk is a refresher, not that
  training, test or inspection." Covered: forklift evaluation (3 years), respirator retraining and fit test,
  hearing conservation, extinguisher education, bloodborne pathogens, asbestos, lead, permit-space rescue practice,
  lockout periodic inspection, and EPA Worker Protection Standard training (named as EPA).
- **Later:** per-person due dates (each operator's evaluation, each fit test, certificates) and trigger prompts
  (after an incident or a new truck or respirator) are a separate feature.

## Safety profile and renewal packet (built, migration 0020; partner portal phase 1)
- **Company first, privacy first.** The profile is the company's own summary of its safety effort. Nothing is shared
  until the company sends the PDF or makes a private link (below). Partner access (phase 2) needs counsel's privacy
  review and the company's approval per partner.
- **Share with your agent (built, migration 0025):** owners and admins make a private link for the dates on screen,
  say who it's for, and pick 7, 30 or 90 days. The link shows a copy frozen when it was made (counts and rates only,
  the same view and PDF as the company's screen), needs no account to open, and stops working when it expires or is
  switched off. The link is shown once (only its fingerprint is stored); the secret sits after "#" so it never reaches
  a web server's logs. Each open is logged and shown in the list (the company's own admins checking it aren't
  counted). Nothing is deleted. Links need the website address (`NEXT_PUBLIC_APP_URL`) once the site is live.
- **Insurance partner portal (built as a PILOT, migration 0027; needs counsel's privacy review before real use).**
  Hidden in the real app unless `NEXT_PUBLIC_PARTNER_PORTAL=pilot`; on in the preview. On the Safety profile, an owner
  or admin invites an agent, broker or carrier by email and sends them the summary on screen (the same frozen,
  counts-only copy and PDF as a share link). The partner signs in with an email code and sees only the companies that
  sent them something and those summaries: no names, signatures, phone numbers or injury details, no live data. Every
  open is logged and shown to the company. The company can withdraw a summary (gone for the partner, kept on file) or
  remove the partner (all access ends). **Two switches:** the screens need `NEXT_PUBLIC_PARTNER_PORTAL=pilot` at build
  time, and the database refuses invites and sends unless the company is in `private.partner_pilot` (set only by the
  database owner, after counsel's review). **Never free text:** shared copies carry document kinds and dates, not
  titles, and no EMR notes; the database rejects anything else (review 2026-10-10). Summaries are sent, not live, because the profile math runs in the app and a
  second copy in the database would drift; the company sends a fresh one when it wants (for example monthly).
- **Reports → Safety profile & renewal packet** (admins): last 12 months, last month, or picked dates. Shows weekly
  talks held of weeks ended, crew sign-in rate and on-time rate, talks and topics, makeups, daily-plan days,
  inspections, crew-raised issues fixed and typical days to fix, a month table, languages.
- **Honest and worded for the company.** Weeks with no talk recorded are listed on the screen and in red in the PDF;
  they're never dropped. Wording credits what was done and states gaps plainly ("not part of the app"), without instructions or blame in the PDF.
- **Program elements:** the seven elements of a workplace safety program (labelled Florida s. 440.1025 when the
  company ZIP is in Florida), each marked "Shown by app records", "Partly shown by app records" or "Outside the
  app", with the evidence count. The insurer decides any premium credit; the app never says a requirement is met.
- **Self-reported:** EMR per rating year typed from the worksheet (append-only; latest per year shown; always labelled
  self-reported, never computed) and program documents (written program, EMR worksheet, OSHA 300A, other) in private
  storage; the PDF lists titles only.
- **Two PDFs from the same builder:** the renewal packet (12 months) and the monthly program summary. Counts and rates
  only: no worker names, signatures, phone numbers or injury details. No-compliance footer on every page.
- **Pricing idea (Joe, 2026-10-09, not decided):** carriers drive adoption; the app may be paid, discounted for a
  company that shares its profile with its carrier, or carrier-sponsored.

## Plans and prices (built, migration 0048; payment outside the app for now)
- **Why:** an affordable, fair price so trainers and agents can recommend it without scaring clients. Flat monthly
  price by crew size, no per-worker fees.
- **Sizes (src/core/plans.ts):** Crew $29/month, up to 25 people; Company $79, up to 100; Larger $149, up to 250.
  Yearly is 10 months' price. 30-day trial of everything (the operator can change the trial length). Past 250: talk
  to us. Trainers and insurance partners have their own plans (below).
- **What each covers:** Crew has the safety basics: library read aloud in 6 languages, one-phone and QR signing, signed
  PDFs with check codes, daily plans, the app's inspection checklists, training cards and the trainer portal,
  reports, the safety profile and sending it to an agent, offline. Company and Larger add starting new OSHA log
  cases, written programs, your own talks and your own checklists. Sending summaries to an agent is on every plan
  because that's how agents see their clients.
- **Fair to a company that moves down:** nothing it has is locked. It can open, print, correct, review and download
  everything; a new version of an existing case, program, talk or checklist saves. Only starting a new one waits for
  a larger plan. People past the size can't be added (or brought back); nobody on the roster is affected.
- **Only paid accounts are held to a size.** Trial, pilot and complimentary have everything. The database enforces it
  (private.plan_allows, private.people_limit); the screen explains it (Admin → Company → Plan and account → See
  plans and prices, with the "fair price" points). The operator sets the size in the console.

## Trainers and insurance partners with many clients (built, migration 0049; partner side still a pilot)
- **Why:** trainers and agents are how companies hear about the app. It has to be easy for them to see every client
  at once and to bring new ones in, and it's free for them.
- **Client list:** the partner portal opens on "Your clients": totals (clients, average crew sign-in, clients with
  missed weeks, summaries to refresh) and one card per client with the latest summary's sign-in, on-time and missed
  weeks, open issues and flags ("Latest summary is over 35 days old", "2 weeks with no talk", "Up to date"). Missed
  weeks are never hidden. Older summaries open from the card. The trainer portal adds "Your clients" with people
  shared and cards waiting, approved and declined.
- **Ask for a fresh summary:** a partner asks a client (once a week at most, optional note). The company sees it on
  the Safety profile until it sends a newer summary to that partner; the company decides.
- **Organizations:** a trainer or agent makes their training company or agency, adds staff by email (admins and
  staff), and chooses which clients go in its shared list ("Shared with: Only me / the organization"). Only the
  person the company invited can move a client in. The company sees the organization and everyone in it under
  Training → Trainers and Safety profile → partners; every open is logged by person; removing the partner or trainer
  ends access for all of them. An organization keeps at least one admin.
- **Invite link:** each partner gets a link (`/setup/?ref=CODE`). Sign-up shows "Recommended by …", records which
  link brought the company in, and Admin offers once to add that person as trainer or insurance partner. The link
  shares nothing; the partner sees how many companies signed up and the names only of those that connected.
- **Pilot rule unchanged:** company-side partner invites and sends still need `NEXT_PUBLIC_PARTNER_PORTAL=pilot` and
  `private.partner_pilot`, and counsel's privacy review (now including organizations) before real use.

## Trainer and partner plans, classes, certificates, finding companies (built, migrations 0050-0052)
- **Their own rates (src/core/plans.ts PARTNER_PLANS):** Trainer and Insurance partner plans, each with its own price
  (starting at $29/month each; Joe sets the real numbers). A 30-day trial when they first open their portal. Every
  company that signs up with their invite link and starts paying earns them 6 free months (stacking, once per
  company). Counting paying companies, not sign-ups, keeps fake sign-ups from earning anything. Their client lists,
  summaries and cards never lock; only finding companies checks the plan. The operator sets plans in the console.
- **The trainer portal is its own thing:** sections for Clients, Classes, Your trainings (0053), Certificates, Find
  companies and Your account (plan, organization, invite link).
- **Classes:** pick a client, the training (card type), date, place, the card's expiry and who's in it (only people the
  company shared). Each person signs on the trainer's phone; the trainer marks passed or not passed. Closing needs a
  result for everyone and a signature for every pass, sends a card per pass through the company's normal approval,
  and the class never changes after. The company reads its classes and attendance.
- **Certificates:** every card a company approved, with the person, training, dates, current/expired/withdrawn, and a
  landscape certificate PDF with a check code and QR. /verify shows the training, trainer, company, dates and whether
  it's current, never the person's name. Footer: not a license, doesn't certify compliance.
- **Find companies:** a company turns on "We're looking for a trainer" (Admin → Training → Trainers; opt-in), picks the
  trainings it needs and adds a note. Trainers on an active plan see listed companies (name, industry, state from
  ZIP, size band, trainings, note), filter by state and training, and ask to connect (one open request per company,
  30 a day). The company accepts or declines; accepting invites the trainer, and the company still picks who they see.

## What kind of talk a record is (built, 2026-10-12)
- **Badges with icons** on the Records list and the saved record: Weekly talk, Makeup, or Daily plan, plus Own talk
  (the company's own) and Swapped (a different talk than the plan had) when true. Worked out from what the record
  already holds (src/core/recordType.ts); nothing new is stored. The PDF already marks makeups (red), daily plans and
  swapped talks, and now "The company's own talk".
- **While giving a makeup:** the makeup line already on the reading, who's-here, review and signing screens ("Makeup for
  Week 40 (Oct 5 – Oct 9) · reason") is now flagged: gold, with a clock icon, same compact size.
- **Weather on a makeup** says it's the weather the day it was given, where it was given, not the week it makes up
  (record and PDF).
- **Records filter by type:** All, Weekly talks, Makeups, Daily plans, Own talks (with the team and flagged filters).

## Weather saved with each signed talk (built, migration 0057)
- **Why:** for outdoor crews, the weather that day is part of the story (Joe, 2026-10-12): what the crew faced and
  what they were told, on the record the owner hands to an insurer or inspector.
- **What:** when a talk or daily plan starts at an outdoor or mixed jobsite, the same National Weather Service check
  Home uses is saved with the record: temperature, sky, wind and rain chance at the time; the work day's high and low,
  heat index, rain and wind peaks, thunderstorms; and active alerts (or "couldn't be checked"). Shown on the saved
  record ("Weather at the talk") and printed on its PDF.
- **Honest:** labelled as the weather service's forecast for the spot and when it was checked, never as measured on
  site. A check over 3 hours old or from another day isn't saved. Indoor work saves none. Written once at save, never
  changed (append-only, like heat).
- **Right place, every time:** the weather is for the place saved on the record. If the jobsite is changed after the
  check, or a makeup is given somewhere else, it's checked again at save for that place (4 seconds at most; with no
  signal, that place's last check if recent, else none). Never the original week's or another site's weather.
- **Looks:** compact on the record (Joe: "icons... keep the space to a minimum"): the sky icon, temperature and
  conditions in one row; chips with icons for heat, rain, wind, storms and alerts (red when dangerous); one small
  source line. On the PDF (2026-10-13 review): right under the details, one line of conditions split on " · " and
  wrapped only between parts, a red makeup note when it's a makeup, and a small source line.
- **No pin on the jobsite:** the phone's GPS is taken when the talk opens (not at the crew step), so the heat
  reminder and the weather check run while the talk is read.

## PDF layout rules (2026-10-13 review of a real record)
- Footer, every portrait PDF: lines stacked from the bottom edge, "Page N" on the right of the first line, the
  "documents a safety meeting" note on the right of the last line when it fits, else on its own line. Nothing prints
  over anything else.
- Header: a US phone typed as digits prints as (239) 555-0100; a bare license number prints as "License #...".
- "Language presented" is only the language (the industry was mixed in).
- "Where" prints the jobsite name and, under it, the jobsite's address as it was when the talk was saved (migration
  0058; copied like the name, so a later change never changes an old record). Joe chose the jobsite address over a
  street address looked up from the GPS point (that needs an outside lookup service and a signal, and is approximate).
- The sign-in sheet heading never prints alone at the bottom of a page: it moves to the next page with its first
  row, which can leave white space on page 1. On purpose.

## CRM connector: jobsites from a job ID and address (built, migration 0054)
- **Why:** the office already has every job in its CRM. Typing jobsites again is busywork; the CRM can send them.
- **How:** Admin → Jobsites → Connect your CRM makes a key (shown once; only a fingerprint is kept). The CRM sends
  `POST <project>/rest/v1/rpc/crm_jobsite` with the app's public `apikey` header and a JSON body
  `{"key", "job_id", "address", "name", "active"}`. No server of ours: a database function does the work.
- **Rules:** the key only touches its own company's jobsites. A new job ID makes a jobsite (address used as the name
  when there's none); the same job ID updates name and address; a changed address clears the old map pin; `"active":
  false` closes it (never deleted). Job IDs are unique per company and can also be typed on a jobsite. 600 calls an
  hour per key, 10 live keys per company, keys can be revoked at once. A paused company's calls are refused.
- **Not yet:** the job ID isn't printed on talk records (records keep the jobsite name they were saved with).
- **Batch + map pins (migration 0059, 2026-12-05):** `POST <project>/rest/v1/rpc/crm_jobsites` with
  `{"key", "source", "jobs": [{"job_id", "address", "name", "active", "latitude", "longitude"}]}`, up to 500 jobs per
  call, counted as one call toward the 600 an hour. Each job saves or fails on its own and comes back as
  `{"job_id", "jobsite_id", "result": created|updated|skipped|error, "message"}` plus totals. A closed job that isn't
  here yet is skipped (a first load of finished jobs shouldn't make thousands of closed jobsites). A map point is both
  or neither and in range; sent = saved, not sent = the pin stays unless the address changed. The upsert key is the
  job ID per company; `source` is a label. Single and batch go through one shared upsert, so they can't disagree.
- **No address lookup:** a job sent without a map point gets none from us (no geocoding service). It gets the
  phone's GPS when a talk is given there, like any jobsite without a pin.
- **Names:** admins can rename a jobsite in Admin, but the CRM's next update sends its name again. The CRM is the
  source of truth for jobs it sends.

## Crew hazard and near-miss reports (built, migration 0055)
- **Why:** workers see hazards every day; giving anyone a fast, optionally anonymous way to say so is cheap and
  insurers ask for it. Before, only the presenter could log issues, and only during a talk.
- **Who:** anyone signed in to the company (any role, employees too) from Home, or anyone with no account by scanning
  the jobsite sticker's second code ("Anyone: see something unsafe?", `/report/?site=<id>`). Up to 30 sticker reports
  a jobsite a day.
- **What:** something unsafe or a near miss, what was seen, the jobsite, where exactly, an optional photo (shrunk on the
  phone, JPEG/PNG under 1.5 MB). "Leave my name off" keeps nothing about who sent it, not even the account.
- **Offline:** reports from the app are saved on the phone first and send when signal returns, never twice. The
  sticker page holds the report until signal returns while it stays open.
- **Review:** owners, admins and office see Records → Crew reports (new first) and write what was done, once;
  optionally it goes on the issues list with an owner and fix-by date. A report never changes and is never deleted. A
  reporter who gave their name sees what was done.

## Getting started checklist (built)
- Home, owners and admins: add your people, put them in teams, add a jobsite (or have the CRM add them), give the
  first talk, invite a foreman or the office, and (optional) add training cards. Each step ticks itself from what the
  company has. It disappears once the required steps are done, or after "Hide this list" (that phone).

## Weekly email to the office (built, migration 0056; sends once the email service is set up)
- **Why:** nothing reached the office unless someone opened the app.
- **What:** Monday morning (12:00 UTC), owners, admins and office get last week's summary: sign-ins by team (a team
  with no signatures says so, never left out), makeups still owed and those running out within 7 days, expired /
  expiring / missing training cards, open and overdue issues, new crew reports and those waiting for review. Built
  by the same code as the app (`src/lib/digest.ts` → `src/core/digest.ts`), so the email and the app agree. The
  footer says it documents what was recorded and doesn't mean the company is compliant.
- **Control:** each person can turn their own copy off (Admin → Company → Weekly email; office: Records → Crew
  reports). A preview there shows what the email says today. Admins see when it last went out.
- **Sending:** the `weekly-digest` server function (Supabase Edge Functions, approved by Joe 2026-10-12) with Resend.
  One email per company per week, one email per person (no shared address lists), paused or closing companies
  skipped, addresses never logged. Without the Resend key every run is a dry run. Setup steps:
  `supabase/functions/weekly-digest/README.md`.

## Your own trainings (built, migration 0053)
- **Why:** not every training is OSHA's. A company has its own equipment checkouts and site orientations; a trainer or
  training company teaches its own courses (a manufacturer's install course, a level 1 / level 2 program). These are
  housed here like any other card.
- **Who makes them:** a company's owners and admins (Admin → Training → Your own trainings); a trainer on their own, or
  a training company's admins for the whole organization (trainer portal → Your trainings). A training has a name, what
  it covers, and an optional renewal in months (a suggestion for the card's expiry, never a rule).
- **Used like a built-in type:** a training's code is the card type, so job-title needs, Missing/Expiring/Expired,
  classes, approval, certificates and check codes all work the same. Every card, sent-in card and class carries the
  training's name at that moment, so renaming or retiring one never changes a card already given. Retired trainings
  can't be given again; cards stay on file.
- **Who can give one:** the company enters cards for its own trainings; any trainer of the company (its own staff
  invited as trainers, or an outside trainer) can give the company's trainings; a trainer gives their own, and
  organization staff give the organization's to clients in the shared list. A company can't type in a card for a
  trainer's training; it comes through approval. The database refuses anything else.
- **Who sees them:** the owning company's members; the trainer or organization that made it; trainers of the owning
  company; and admins of companies the trainer trains (so they can require it for a job title). No plan gate.

## Written safety programs (built, migration 0047)
- **Why:** insurers, prequalification services and OSHA ask for the written programs; competitors sell binders. Here
  each program is the rule's own list of elements, filled in by the company, versioned and printable.
- **Templates (content, not code, src/content/programs.ts):** hazard communication (1910.1200(e); 1926.59), emergency
  action plan (1910.38; 1926.35), fire prevention plan (1910.39), bloodborne pathogens exposure control plan
  (1910.1030(c)), silica exposure control plan for construction (1926.1153(g)) and general industry (1910.1053(f)(2)),
  lockout/tagout energy control program (1910.147(c)), respiratory protection program (1910.134(c)). Each says who
  needs it and where it's kept, in the rule's terms. Every company sees every program; its industry's come first.
- **Writing one (Admin → Written programs):** one box per element with the paragraph, a plain-words ask and a labelled
  example (never pre-filled). Optional elements say "if this applies". An owner or admin types who approves it and
  saves: a new version every time, never edited. Required elements and the approver are checked before saving.
- **Reviews:** where the rule asks for a yearly review (bloodborne pathogens, silica, the lockout yearly inspection)
  the program shows "review due" 12 months after its last version. "Reviewed, no changes" saves its own version, so the
  history shows when it was looked at. A newer template edition is flagged on the program.
- **PDF:** each element with its paragraph and the company's words (missing ones in red), the approver, and the
  version history. Footer: written by the company, doesn't certify compliance.
- **Everyone can read them:** the rules say the written program is available to employees. My record lists the
  programs on file with their PDF for every signed-in member.
- **Safety profile:** the "written safety policy" element names the programs kept in the app (template titles only) and
  any overdue yearly review; on their own they count as "partly shown", since they aren't the company's overall policy.
- **Not built:** the lockout periodic-inspection certification as its own record; Home or reminder alerts for reviews.

## Training cards and certifications (built, migration 0023)
- **Admin → Training:** every person with their cards (OSHA 10/30, fall protection, scaffold, aerial lift, forklift,
  crane, respirator fit test, hearing, first aid/CPR, bloodborne pathogens, confined space, HAZWOPER, asbestos, lead,
  EPA lead-safe renovator, lead-safe work practices trained by a certified renovator, DOT hazmat employee training,
  EPA WPS pesticide, CDL medical card, DOT reasonable-suspicion supervisor training, flagger, or a typed name). Each card: issued date,
  expiry typed from the card (none = stays current), note, optional photo of the card (private, admins only).
- **What each job title needs:** tick the cards a title needs; anyone with that title shows **Missing** until one is
  on file. Status per card: current, expiring (within 30 days), expired, missing. Home tells admins the counts.
- **Append-only:** a renewal is a new card; a mistake is withdrawn with a reason and stays on file. The latest card per
  type counts.
- **The app never works out an expiry from a rule.** Rule notes show only where the rule text was checked (the
  repeat-talk rules, crane 29 CFR 1926.1427, scaffold 1926.454, hazmat 49 CFR 172.704, lead-safe worker 40 CFR
  745.90/745.86, DOT supervisor 49 CFR 382.603). HAZWOPER, CDL medical, fall protection, OSHA 10/30,
  first aid, confined space and RRP have no note until their rule is checked.
- **Who sees cards:** owners, admins and office see the company's; employees see only their own on their home screen;
  presenters see none. Photos of cards: admins only.
- **Trainer portal (built, migration 0026):** Admin → Training → Trainers. An owner or admin invites an outside trainer
  or training company by email and ticks which people the trainer may see. The trainer signs in on the website with an
  email code and sees only each inviting company's name and those people's names and job titles (no records, talks,
  reports, phone numbers or anyone else). They send a card (same form as the admin's); it waits as "Waiting for the
  company" until an owner or admin approves it (then it's a training card noted "Sent by trainer …") or declines it
  with a reason the trainer sees. Reviewed once; nothing deleted. Removing a trainer ends access at once; cards they
  sent stay on file. A card is saved on the trainer's phone first and sends when there's signal, never twice. A trainer
  can have at most 200 cards waiting and upload 100 photos a day. All waiting cards always show to the company. An
  approved card is tagged "Sent in by a trainer" (linked to the submission, not written into the note).
- **Safety profile:** the training element adds "Training cards entered by the company, as of today: N current,
  N expired, N missing" (labelled as company-entered; expired and missing said plainly).

## Your own talks (built, migration 0029)
- **Why:** the library can't know a client's site rules, a machine only one company runs, or last week's near miss.
  Competitors that win on library size still can't cover these; a company writing its own closes that gap without a
  bigger library for its own sake.
- **Where:** Admin → Talks → Your own talks (owners and admins). Write a talk (title, opening line, sections with
  points, a question for the crew, minutes, optional rule or reference) or start from a library talk and make it fit.
- **Versions, never edits:** each save is a new version; records keep the exact words that were read, as with every
  talk. Retiring is a version marked retired: it stops being offered, records keep their text, and a week already
  planned with it still shows it.
- **Using it:** "Give it now" starts it like any talk; it can be ticked into the rotation (Talks in your plan) or
  swapped into a week (Plan, "Your own talks" group). It never joins the rotation by itself, so adding one never
  shifts planned weeks.
- **Spanish:** optional. It starts blank with the English shown in each box as the thing to translate, must be whole
  to save, and shows with the "not yet checked" warning until someone who reads Spanish checks it and is named on
  that version. Changing any words sets it back to draft.
- **No signal:** the company's talks are kept on the phone, so a planned company talk still opens offline. A phone
  that never loaded them says so instead of breaking.

## Check a record from its PDF (built, migration 0030)
- **Why:** a paper sign-in sheet can be filled in after the fact; nobody can tell. Every record PDF now carries a check
  code and QR code. An inspector, insurer or general contractor scans it and sees what was saved, straight from the
  database, so the paper can be trusted without an account.
- **What it shows:** company, talk (and its English title), when it was held and saved, the plan week or makeup week,
  and how many were on the roster, signed, didn't sign and were absent, plus whether the presenter signed. No names,
  signatures, places, photos or ids: the paper has those; the check shows the paper matches.
- **The code:** 16 characters with no look-alikes (no 0/O, 1/I/L), about 79 random bits, printed in groups of four in
  the PDF's "check this record" box and every page footer. The QR opens `/verify/#CODE`; the code after `#` never
  reaches a web server. Typed codes accept any case, dashes or spaces. Every existing record got a code too.
- **Honest:** flags show as saved. A mistyped code says no record has it and to check each character.

## OSHA 300 log and 300A summary (built, migration 0031)
- **Why:** competitors bundle injury recordkeeping; a company running talks here had to keep the OSHA log somewhere
  else. Now the log, the yearly summary and the confidential privacy list come from the same app.
- **Who:** owners and admins only. Injury details are health information: no presenter, office, employee, trainer or
  partner sees them, and nothing goes into shared summaries (counts may join the safety profile later, after
  counsel's privacy review).
- **The log (Form 300 columns, checked against 29 CFR 1904.29, 1904.7 and 1904.32 on 2026-10-10):** case number,
  name, job title, date, where, what happened; one box for the most serious outcome (death, days away, job transfer
  or restriction, other recordable); days away and restricted (calendar days from the day after, capped at 180, days away and restricted together); type
  (injury, skin, respiratory, poisoning, hearing loss, other illness). The database checks the days match the box.
- **Privacy cases** (the six kinds in 1904.29(b)(7)) print "Privacy case"; names go on a separate confidential list.
  Only an illness can be withheld at the person's request.
- **Versions, never edits:** an update is a new version; "not recordable" takes a case off the log with a reason and
  keeps its history. Case numbers count up per year and never change. Times come from the database clock.
- **300A:** totals (zeros with no cases), establishment, industry and NAICS, annual average employees, hours worked,
  certifier name, title and phone; the executive signs and dates the paper. Carries the employee access and falsifying
  statements and the posting dates (Feb 1 to Apr 30). January to April, Admin reminds to post last year's.
- **Rates:** recordable and days-away/restricted per 100 full-time workers (200,000 hours) once hours are entered.
- **Review (2026-10-10, migration 0032):** an independent review found no critical or high issues; fixed: database clock
  on talk versions, talk content shape checked, combined 180-day cap, no future injury dates, confidential label on
  every privacy-list page.
- **Form 301 (built, migration 0033):** each case carries its incident report, fields 2–18 in the form's order, with
  what's still missing shown on the case and the PDF. Names typed into boxes 14–17 are caught (those boxes go to OSHA).
- **Filing online (built):** from the NAICS code and everyone employed at any time in the year, the app says what the
  rule appears to ask for any industry: keep the log or not (10 or fewer; partially exempt industries), file the 300A
  online (20–249 in an Appendix A industry, or 250+), and the 300 and 301 too (100+ in an Appendix B industry), due
  March 2. It builds OSHA's upload files in OSHA's exact column names; the case file never carries the name, address,
  doctor or facility. Every industry in the app offers common NAICS codes as a starting point. OSHA's lists use 2012
  NAICS codes; a newer code is matched by prefix and flagged to confirm on OSHA's site.
- **Honest limits:** the app keeps the log and builds the forms; deciding recordability is the company's. It reminds
  about 8-hour and 24-hour serious-injury reports (1904.39) but doesn't send them, and it doesn't submit to OSHA (the
  company uploads the file).
- **More than one location (built, migration 0040):** a separate log for each establishment expected to run a year or
  longer (1904.30(a)); short-term jobsites can share one log (1904.30(b)(1)). The main log carries the company's name;
  "More than one location?" adds others. Each log has its own cases, 300A, PDFs and online filing files (one 300A file
  per location, as OSHA's size thresholds are per establishment). The 10-or-fewer exemption counts the whole company
  (sum of each log's headcount, which can only overstate). A case stays on the log it was put on; a location is closed,
  never deleted. Case numbers count across all of a company's logs, so they build on each other and each stays unique
  (decided with Joe, 2026-10-11).

## Topic icons and spreadsheet export (built)
- **Topic icons:** every talk shows a small icon for its topic (weather, falls, electrical, fire, chemicals and air,
  vehicles, machines and tools, body and PPE, health, people and emergencies, digging and tight spaces), worked out
  from the talk itself. On the talk picker, Home's "Coming up" list and as a chip above the talk's title.
- **Spreadsheet:** Reports → "Download spreadsheet (CSV)": one row per person per week. Accents come through in Excel,
  and nothing typed into a name can run as a spreadsheet formula.

## Inspections (built, migration 0034)
- **Why:** inspections were the biggest feature competitors had that we didn't. Here they're tied to the rules that ask
  for them, for every industry, and they feed the same issues list as talks.
- **Checklists (content, not code):** an "Every job" set (fire extinguishers, walkways and exits, first aid, ladders,
  cords and tools, chemical labels and safety data sheets) plus each industry's own: scaffolds, trenches, harnesses,
  aerial lifts and rigging for construction; roof setup, brackets, kettles and hoists for roofing; temporary power and
  lockout for electrical; forklifts, cranes, guards and grinders for plants and warehouses; the driver vehicle
  inspection and cargo securement for trucking; tractors, PTO guards and grain bins for farms; bucket trucks and
  climbing gear for utilities; sharps containers for healthcare; EPA's weekly stormwater site inspection for
  construction (2022 Construction General Permit; a site under a state permit follows that permit) and the weekly
  hazardous waste storage area check for auto shops and plants (small and large quantity generators); and so on. Each names how often its rule asks for it
  and every item cites its paragraph. Every industry gets at least two of its own (a test enforces it).
- **Running one:** pick a checklist (what's due comes first), say what's being inspected, mark each item pass, fail or
  not applicable ("mark the rest as pass" for speed), a failed item needs a note and can take a photo and go on the
  issues list, the inspector signs. Saved on the phone first, uploaded when there's signal, never edited after.
- **Due:** from how often the rule asks (each shift, daily, weekly, monthly) and the last one saved. Only checklists the company
  has started using count as due, so a roofer without a trench isn't told a trench check is due.
- **Not added on purpose:** fire drills and emergency-light tests. No federal OSHA rule sets a schedule for them
  (local fire codes and CMS do); they belong in a drill log, not an inspection checklist.
- **After:** a failed inspection offers the related talk. The PDF lists every item, notes, photos, the signature and a
  check code that /verify accepts (counts only, no names, places, photos or the free-text subject).
- **Wording check (built, migration 0039):** /verify also says whether the inspection used the app's own checklist
  wording, word for word: the database fingerprints the saved title, rule and items (SHA-256) and the page compares it
  with the same checklist and version in the app. A mismatch says so plainly; an edition this copy of the app doesn't
  carry says it can't compare.
- **Your own checklists (built, migration 0045):** owners and admins make checklists for checks the app doesn't list
  (a crane setup, a truck walk-around, a site opening): a name, how often, an optional rule line, and one item per line
  (a rule reference after "|"). They run exactly like the app's checklists (pass, fail or n/a, notes, photos, signed,
  failures to the issues list, PDF, check code) and count on Home's "due" card and in reminders. Changing one saves a
  new version; retiring stops it being offered; inspections already saved keep the items they checked. Kept on the
  phone so they run with no signal. The check page says it's the company's own checklist rather than comparing it
  with the app's wording. A job hazard analysis is the daily pre-task plan (tasks, hazards, controls).
- **Reminders (built):** on the phone, a 6:45 AM reminder lists the checks due by then (today if it's still early,
  else tomorrow), from the same list as Home's count. Only "Every job" checks and ones the company has used.
- **Honest:** every item ends pass, fail or not applicable; failures are never hidden. An inspection documents that
  someone looked; it doesn't certify a site.

## Tailor with AI (built, migration 0036; off until set up)
- **Why:** competitors draft talks with AI. Here AI only helps a company make a library talk fit its own work, and the
  result is a draft a person checks, never a talk the app shows on its own.
- **How:** Admin → Talks → "Tailor a library talk with AI": pick a talk, say a little about the work (equipment,
  sites, tasks). A small server function (the app's only server code, approved by Joe) checks the caller is an owner
  or admin of that company, keeps a usage log (20 drafts a day per company), and asks the AI for a version that keeps
  every rule and number of the source and adds none. The app re-checks the answer: a draft that adds a number, drops a
  rule reference or mentions compliance is refused. The draft opens in the company-talk editor with a notice to read
  every line; saving makes it a company talk marked AI-drafted. Works the same for every industry (the prompt uses the
  company's industry and where it works).
- **Limits (review, migration 0037):** 20 drafts a day per company and per person, 300 a day overall; the function
  looks up the library talk itself, so it can't be used to send the AI anything else. The check also catches numbers
  written as words, numbers the draft dropped, and "OSHA-approved" style wording.
- **Setup (Joe):** `supabase secrets set ANTHROPIC_API_KEY=…` in a terminal (never in chat or the repo),
  `supabase functions deploy tailor-talk`, then `NEXT_PUBLIC_AI_TAILORING=on`. Until then the button doesn't show.
- **Not yet:** AI translation (translations still need a person who reads the language), AI crew summaries for the
  safety log.

## Security review (2026-10-10, migration 0024)
- Independent review before partner access: 1 critical, 2 high, 3 medium, 4 low. Fixed: talk records and attendance can
  only be saved through the checked save (no forged "signed" rows or backdated records); invites can only be claimed by
  an email-code account; email confirmation on; admins can't add arbitrary accounts or rewrite memberships; people
  can't be deleted; who-did-it columns come from the signed-in user; issue history kept when an issue is reopened; a
  shared phone only uploads the saved talks of the person signed in.
- **client_id per company (built, migration 0041, Joe's go 2026-10-11):** the id a phone makes for an upload is unique
  per company, not across all companies, on records, issues, safety events and inspections, so a retry never collides
  with or reveals another company's row. **Deferred:** a reviewed safety event can still be edited by admins.
- **Hosted project:** turn on "Confirm email" in Supabase Auth settings before real use.

## Crew signs on their own phones (built, migration 0043)
- **Why:** the most common feature competitors had that we didn't (QR self sign-in). Speeds up big crews.
- **How:** on the presenter's own signing turn, or the review screen, "Crew signs on their own phones" shows a QR code.
  Each crew member scans it with their camera (no app, no account), picks their name from that talk's roster, taps the
  signing statement (in the talk's language, with English under it) and signs. The signature appears on the presenter's
  phone within seconds and goes into the talk; the presenter's screens skip anyone already signed. The talk then saves
  exactly as before (same record, PDF and files).
- **Limits:** only for that talk, only names on its roster who are marked here, once per name, while the presenter has
  it open (1 hour at most; "Stop phone signing" ends it). Walk-ins and anyone marked absent sign on the presenter's
  phone. Needs signal on both phones; without it, everyone signs on the presenter's phone as before. Marking someone
  "Isn't here" after they signed by phone sticks. Right before saving, the app checks once more and shows anyone who
  just signed before it saves.
- **Privacy:** the code shows only the company name, talk title, statement and roster names. Only the code's fingerprint
  is stored. Signatures wait in a private table only that company's presenters can read; each is deleted as soon as the
  presenter's phone takes it, the rest when the talk is saved or discarded, and every check-in a day past expiry is
  cleared. Only real PNG images under 200 KB are accepted. A paused company's code just looks closed.
- **Which team:** the names offered are the people on the team the presenter picked on "Who's here" (or all teams, or
  those who still need the talk), marked here. The team's name shows on the QR screen and the crew's phone.
- **Location flag (migration 0044; Joe: "if someone isn't at the site or in proximity to the person giving the talk it
  should flag"):** the talk's spot is the presenter's GPS, or the jobsite's pin. When a crew member sends their
  signature, their phone's location is checked once against it, in the database. Near = within the at-site distance
  (400 m) plus both phones' GPS accuracy. Flagged: far away, "location not shared" (they said no), or "couldn't be
  checked" (GPS failed, rougher than 500 m, or no spot for the talk). A flagged signature still counts as signed (they
  did sign) and the flag is never hidden: on the presenter's list as it arrives, on the review screen, on the saved
  record ("Signed on own phone 1.4 mi from the talk"), counted in the record's flags, and on the PDF in red. The
  database keeps each flag when the presenter's phone takes the signature and the saved record uses that, so an
  edited app can't clean a flag. Only the distance is kept, never where the worker was.
- **Honest limits:** the flag is worked out from what the phones report, and the talk's spot comes from the
  presenter's phone (or the jobsite pin); a determined person can fake a phone's location. It shows who signed from
  somewhere else, not proof of who was there. Release note: migration 0044 and the app update go out together (the
  new crew page needs it; the old one stops working once it's applied).

## Running many companies (built, migration 0042; decided with Joe 2026-10-11)
- **Plans:** each company has a plan: Trial, Pilot, Paid or Complimentary, plus an optional trial end date. Labels only
  for now: no payment in the app (Joe: "plans only, no payment yet"). The operator sets the trial length for new
  companies (empty = trials don't end) and each company's plan in the console. Admins see a note in a trial's last
  week and after it ends; a trial ending doesn't stop anything by itself. Crews never see billing notes.
- **Pause = read-only:** the operator can pause a company with a reason. Everything stays viewable and downloadable (its
  OSHA records must stay reachable); nothing new saves or uploads. Enforced in the database on every table holding
  company data (a test fails if a new table misses it) and on file uploads. Read-only never means less safe: share
  links keep opening, and switching access off (revoking a link, removing a trainer or partner, taking someone off the
  roster, changing app access) still works. A banner on every screen says so: owners and admins see why. (The phone
  preview shows the banner but doesn't block saves.)
- **Service console (/platform/):** for the people running the service only (private.platform_admins, added by hand
  in the SQL editor; a "Service console" link appears on their Home). Every company with counts: accounts, active
  people, talks (30 days and total), inspections, last talk. Set plan, pause, resume, trial length, remove, and a log
  of every operator action that outlives a removed company.
- **Support access (Joe: full access, every look logged):** to help a company, the operator types what they asked for
  and opens its working records: setup, accounts, people and teams, latest talks with who signed, issues, inspections,
  safety log, training cards. Never: the injury log's details (counts per year only), incident titles, signature or
  photo images, phone numbers or employee IDs. Issue text is shown as the crew typed it. Read-only. Each look is logged with the reason and listed for the company's owners
  and admins under Admin → Company → Support access.
- **Download all your data:** owners and admins download a ZIP of every row the company has (each table as CSV and
  JSON) and, optionally, every file. Works while paused or closing. The table list comes from the database, so a new
  table is never left out; share-link secrets are left out.
- **Closing (30-day grace):** an owner types the company name and asks to close. For 30 days the data stays and an owner
  can cancel. After that the operator removes it: on their Mac, `npm run ops:purge-company -- "Name" --confirm` (dry
  run without `--confirm`) removes the rows (the database re-checks the 30 days and the exact name, and logs it), then
  every file. The console can remove rows too; `--files-only <id>` finishes the files.
- **Not built:** payment (Stripe or invoices) and per-plan limits. Before the first paying customer.

## Product name (placeholder, 2026-10-09)
- **Working name: Tuvant** (Joe, 2026-10-09; Latin *tueri*, to watch over). Earlier working names: **Keel** (dropped:
  a pending "KEEL" trademark for document and workflow software, Osgood Advisory, class 42) and **Salvant** (dropped:
  too close to Salus, a construction safety app for the same crews; SALVUS and SAVANT nearby). A first web check found
  no "Tuvant" company, product or trademark. Domains open on 2026-10-09: tuvant.io, gettuvant.com, tuvantsafety.com
  (tuvant.com is taken). Watch-out for the clearance attorney: it sounds like TÜV, the safety-testing and
  certification group. Final name waits on that clearance.
- **Logos (Joe picked D and B on the "Salvant logo ideas" board, kept for Tuvant):**
  - **Product mark, D:** bold lowercase "tuvant" (Archivo 800, the app's title font) with a rule under it, a bar and
    a dot: the signature line. The app, app icon (a lowercase t with a curved foot over the rule, on deep forest; a
    straight-footed t read as a cross), website, App Store.
  - **Company mark, B:** spaced serif TUVANT (Fraunces) between thin rules, with SAFETY PROGRAMS under it. Partner
    and insurer material, letterhead, the website footer.
  - Both are drawn as outlines (`src/content/logo.ts`, `logo.json`), so they need no font; files for print and
    designers in `public/brand/` (`npm run icons` regenerates them and the app icons).
- **Brand colors:** deep forest #1F4D3A, warm off-white #F6F5F0, charcoal #1E2422; the app keeps its bright green
  #3DDC97 for buttons and "done", gold #FFC24B for streaks. Look book ("Salvant look book" board, 32 brands in seven
  industries): dark green is unclaimed in safety, construction, industrial, insurance and workforce; avoid orange,
  mint as a lead color, purple and red.
- **Tagline:** "Every talk. Every signature. Every time."
- Set in one place: `src/content/brand.ts` (plus `appName` in `capacitor.config.ts`). The real artwork comes from a
  designer working from these directions.

## Shown inside a company's own system (built 2026-12-05)
- **Why:** a company with its own ops system wants the whole app in it (a Safety page), not just data.
- **How:** the company's system shows the app in a frame. Which sites may do that is deployment config, never code:
  `NEXT_PUBLIC_EMBED_ORIGINS` (comma-separated web addresses). Not set = no other site may show it. Inside any other
  site the app shows "can't be shown inside this site" and a button to open it on its own (stops clickjacking).
  Rules: `src/core/embed.ts`; guard: `src/components/EmbedGuard.tsx` (the preview swaps it for a pass-through,
  since the preview itself runs in a frame).
- **Sign-in:** the same email code or password, typed inside the frame; once per device and browser.
- **The site must be public:** a host-level login (Vercel's) can't show inside another site.
- **The frame needs** `allow="geolocation; camera; microphone; clipboard-write"` so GPS, hazard photos and read-aloud
  work.

## Password sign-in (built 2026-12-06)
- **Why:** offices that already sign in to their own system with email and password (Joe's ask, for using the app
  inside RomanOS) don't want to wait for an email code every time.
- **How:** anyone signed in sets or changes a password from **Set or change password** next to "Signed in as"
  (company home, employee home, trainer and partner portals) or **Change password** under their email in the side
  menu on a big screen (every page, including inside a company's own system). Then "Sign in with a password instead" on the sign-in page. The browser remembers
  which way it last used (a convenience only).
- **Rules (src/core/password.ts):** at least 10 characters (a phrase works), under 72 bytes, not the email, not one
  character repeated, typed twice. The server's own minimum is 10 too (`minimum_password_length`; set the same in the
  hosted project: Authentication → Providers → Email).
- **Never a password sign-up:** new accounts always start with an email code, so every email is proven before a
  password can be set. A failed sign-in never says which part was wrong.
- **Forgot password (2026-12-06):** "Forgot password?" under the password field: email → 6-digit code → new password,
  all on the sign-in page (no reset link to tap, so it works in the phone apps and inside a company's own system).
  It never makes an account and never says whether the email has one ("If that email has an account, we sent a code").
- **Not done:** usernames instead of emails (they let outsiders test which names exist); Google sign-in (offered,
  not chosen yet).
- **New version while open (2026-12-06):** a page left open (a tab, or the app inside another system) checks for a
  new build when it comes back into view; when one takes over, a note says "A new version of the app is ready" with
  Reload. Before this, an open page kept running the old code until a manual reload (Joe hit this testing the reset).

## Type-to-find jobsites (2026-12-06)
- With hundreds of jobs from a CRM, the jobsite dropdowns became unusable. Every jobsite picker (Home, the talk's
  "Where", hazard reports, the safety log) is now one search box: type part of the name, address or job number;
  every word must match, any order. Best matches first, then nearest when the location is known.
- **Find nearest:** standing on a pinned jobsite picks it; otherwise the closest five are listed with distances.
- Searches only the company's own list: no address lookup service, nothing leaves the phone.

## Computer screens (2026-12-06)
- Phones keep the one-column layout. On a computer (1024px+), pages with the side menu use the width (up to 72rem):
  Records as a table (day · talk · team and place · attendance), People with columns (title · ID and phone · app
  login), crew reports, issues and training cards two across; Home stays two columns.
- Step-by-step pages without the side menu (the talk, setup, sign-in) stay one centered, readable column (48rem).
- The top bar is no longer a translucent band across a computer screen; the full forecast centers its bar with its
  content and shows "now" beside radar and the work day.
- **Inside a company's own system** (allowed embed): no logo bar and no Tuvant brand in the menu, since the host's
  title bar already names the page; menu, account, offline status and actions stay.
- **Admin → Jobsites with hundreds of places:** "+ Add a place" opens the add form (open by default only when there
  are none); a search (name, address, job number) over short rows (name · address · job · pinned or not), 50 at a time
  with "Show 50 more". Tap a row to edit that one place; Done closes it.

## Crews from a CRM (migration 0060, 2026-12-07)
- `POST <project>/rest/v1/rpc/crm_crews` with the same company key: `{"key", "source", "crews": [{"crew_id", "name",
  "active", "members": [{"member_id", "name", "active", "language"}]}]}`. Up to 100 crews and 2,000 members per call,
  one call toward the 600 an hour. Per-crew results with member counts (created, updated, deactivated, skipped, errors).
- A crew becomes a team and its members people on it (crew members who sign; no job title until the company sets one
  in the app). Names and language only: no phone, email or pay.
- Upsert keys: crew ID (team) and member ID (person), per company. People and teams made by hand are never touched.
- Never deletes: `active: false` on a member or the whole crew takes them off rosters and keeps their records. A
  member sent under another crew moves to it. A closed crew or person that isn't here yet is skipped.
- The CRM is the source of truth for what it sends: a rename in the app is overwritten by its next send.
- Then at a talk the presenter picks the team and checks who's there (the existing roster).

