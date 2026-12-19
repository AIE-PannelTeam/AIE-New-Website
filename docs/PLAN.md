# AIE Website: Plan and folder map

Source of truth: `docs/prompts/00_Foundation.md`, `docs/prompts/Master_Prompt.md`, `docs/prompts/00_Common_Context.md` and one prompt per page (`01_Home.md`, `02_Programs.md`, ...).
Colours: the prompts say navy/gold, but the site uses the Arctic Ice palette in `src/styles/tokens.css` (user decision 2026-12-10).
Reference images for each page go in `docs/references/` (they are layout references only; the pink pins and the "Animation Plan" panel are never built).

## Stack decisions (approved 2026-12-07)
| Topic | Choice | Why |
|---|---|---|
| Framework | Next.js 16 App Router, TypeScript 6 strict | TS 7 not yet supported by eslint-config-next |
| Styling | **CSS variables + CSS Modules** (no Tailwind) | tokens live in one file, custom GSAP-heavy design |
| DB / Auth / Storage | NEW Supabase project, Mumbai (ap-south-1), Free plan in dev. Never the ERP database. Schema as SQL migrations in `supabase/migrations/` | user decision |
| Hosting | Not decided. Compare options with monthly cost before deployment (do not assume Vercel) | user decision |
| Secrets | `.env.local` only, filled by the user; `.env.example` lists names | user decision |
| Validation | Zod, shared by client and server | per prompt |
| Motion | GSAP + ScrollTrigger (lazy plugins per page), CSS for small things | per prompt |
| Tests | Vitest (unit), Playwright (e2e, mobile viewports), SQL RLS tests | checklist section 14 |
| Package manager | npm | already installed (Node 24, npm 11) |

## Folder map
```
docs/                     prompts, this plan, reference images
public/
  brand/                  official logo files (light + dark, from office)
  icons/                  favicon, app icons
  og/                     Open Graph images 1200x630
src/
  middleware.ts           security headers, admin auth guard, old-URL redirects helper
  app/
    layout.tsx            fonts, tokens, skip link
    not-found.tsx         "This station doesn't exist." + mini Line Map
    error.tsx, global-error.tsx, offline/
    sitemap.ts, robots.ts
    (public)/             public site: shared Header, Footer, floating WhatsApp
      page.tsx            01 Home
      programs/           02    entrance/  03    skills/   04
      careers/            05    about/     06    results/  07
      campus/             08    admission/ 09
      privacy/ terms/
    (portal)/learn/       10 Student Portal / DPP (Phase 3), noindex
    admin/                12 Admin, noindex: login, enquiries, programs, branches, notices, settings
    api/enquiries/        enquiry insert endpoint (rate limit, honeypot)
  components/
    layout/               Header, MobileMenu, Footer, FloatingWhatsApp, MobileBottomBar, SkipLink
    ui/                   Button, Chip, Card, Input, Select, Checkbox, Modal, BottomSheet,
                          Toast, Tabs, Skeleton, EmptyState, ErrorState, PhotoFrame
    motion/               RevealOnScroll, SplitFlap, RollingNumber, DrawPath, MagneticButton, Confetti (lazy)
    line-map/             AIE Line Map (signature metro-route SVG)
    forms/                EnquiryForm parts (minor / guardian consent block)
    seo/                  JsonLd helpers
  features/<page>/        page-specific sections (home, programs, admission, admin ...)
  hooks/                  useMotionAllowed, useScrollDirection, useFocusTrap, useScrollLock, usePageVisibility
  lib/
    supabase/             browser, server and service clients
    validation/           Zod schemas (enquiry, admin forms)
    data/                 typed queries (settings, branches, programs, notices ...)
    seo/                  metadata builder, JSON-LD builders
    analytics/            track() with the fixed event names, no personal data
    security/             rate limit, honeypot
    whatsapp.ts, format.ts
  styles/                 tokens.css, globals.css, typography.css, motion.css
  types/                  database.ts (generated from Supabase)
supabase/
  migrations/             schema + RLS policies
  seed.sql                only verified content (section 12)
  tests/                  RLS tests (logged-out cannot read enquiries)
tests/e2e, tests/unit
```

## Build order
Phase 1: 00 Foundation → 12 Admin (Login, Enquiries, Programs & Fees, Branches, Notices, Settings) → 01 Home → 02 Programs → 09 Admission → header link to old DPP portal → 11 Mobile → launch
Phase 2: 03 → 04 → 05 → 06 → 07 → 08, each with its admin module → 11 again
Phase 3: 10 Student Portal. Later: ERP.

## Open questions for the office
- Official logo files (light + dark, transparent)
- Mehdipatnam branch timings
- WhatsApp number (which of the two phones?), social links
- Final coaching fee list (not seeded until confirmed)
- Privacy / Terms text (holding pages live at /privacy, /terms, noindex). Refund policy page removed on request (2026-12-12).
- Old DPP portal URL and access to its code / data structure
- ~~Supabase project~~: new project created and connected (2026-12-12); migrations still to be applied

## Page 03 Entrance Exams: built 2026-12-12
- Routes: `/entrance` (hub, opens on TG EAPCET), `/entrance/eapcet|ecet|polycet` (static, own title + Course JSON-LD); `/entrance?exam=x` 301 → `/entrance/x`. Exam switch = pushState + View Transition, no reload.
- Data: migration `20261212000001_entrance.sql` adds `dpp_questions` (public sees only verified rows whose IST day has come) and `chapters` (priority 1–3 or empty). Seeded only what Prompt 03 gives: the |adj A| question (answer 4) and 10 Maths chapter names, no priority.
- Exam date / full-course fee: `exams.exam_date` / `exams.fee` (empty = "to be announced" / "Fee on request"). CTA branch + timing: active `batches` rows with type `entrance`.
- Button says "Book a demo" (not "free") until the office confirms the demo is free.
- "Solve 5 more" and Practice links use `NEXT_PUBLIC_DPP_PORTAL_URL`; hidden while it is empty.
- Countdown counts to 00:00 IST of the exam day; `/api/time` gives server time so a wrong phone clock does not matter.
- Office still owes: official exam dates, full-course fee, entrance batch timing, chapter priorities (weightage blueprint) + Physics/Chemistry/ECET/POLYCET chapters, daily questions.

## Pages 04 Skill Courses and 05 Career Guidance: built 2026-12-12

Migration `20261213000001_skills_careers.sql` (run after 20261212):
- `skill_courses`: adds `slug`, `tools`, `eligibility`; `syllabus_by_week` must be an array of `{"title","topics":[]}` (the last week is the final project).
- `batches.skill_course_id` links a batch to a course; the next batch line shows only when one is set.
- `settings`: `certificate_note`, `skills_project_photo_url`, `counselling_url` (all empty = hidden).
- `career_branches` (10 seeded; only CSE content published), `counselling_steps` (7), `counselling_documents` (12).

Routes: `/skills`, `/skills/[slug]` (sheet opens over the page; `?course=` redirects), `/careers` (`?branch=` deep link).

Defaults chosen (the prompts asked for these, the office has not confirmed them):
- Grey Slate palette instead of navy/yellow blueprint.
- "Get 1-to-1 guidance" instead of "Free guidance" (same reason as "Book a demo").
- No syllabus shows "Syllabus on request"; the photo, certificate condition and official counselling link stay hidden until set.
- Branch categories (Software & IT / Core / Emerging) need checking by the office.

Office to fill: syllabus, tools, eligibility per course; batches with `skill_course_id`; certificate note; project photo; counselling URL; content for the 9 other branches; step help text.

## Pages 06 About & Faculty and 07 Results: built 2026-12-12

Migration `20261214000001_about_results.sql` (run after 20261213):
- `faculty` (8 teachers from Prompt 06; no photos, topics or profile consent). The database refuses a photo without `photo_consent`. `sort_order` sets the order on the wall.
- `settings.about_photo_url` (hero photo; empty = plain frame).
- `result_boards` (5 boards; `url` and `status` empty until the office fills them: "LINK SOON", no status shown).
- `students` + `test_scores` (private: no public read) and `lookup_result()`: ID + date of birth + last 4 mobile digits. Same answer for unknown ID and wrong details; 5 fails in 15 min locks that ID and that visitor for 15 min. Only the last 4 digits of the mobile are stored.
- `toppers`: the database refuses `published` without `verified` + student consent, and guardian consent for under-18s.
- `google_reviews`: exact text, real rating, `published` needs `permission_at`. Not seeded.

Routes: `/about` (`#faculty`, `?dept=civil`), `/results`, `POST /api/results/lookup` (no-store, 10 requests / 10 min per visitor), `GET /api/results/boards` (polled every minute).

Decisions (approved 2026-12-12, "ok go on"):
- Result verification by date of birth + last 4 digits (option A). SMS OTP later needs a paid SMS provider + DLT registration.
- The 8 teachers show now; office to verify the list.
- "(PhD)" kept exactly as written until the office confirms.
- "Download PDF" is "Save as PDF" (the browser's print dialog).

Office to fill: scores (students + test_scores; this is double entry with the ERP), official board URLs and statuses, faculty photos (with consent), topics from each teacher, hero photo, toppers with consent records, Google review text with permission.

## Menu change + Events page: 2026-12-12

User request: switch off Entrance, move About to 2nd place, replace Results with Events (photos of events already held at AIE; no registration).

- Menu: Programs · About · Skills · Careers · Events · Campus.
- `ENABLED` in `src/lib/site.ts` switches pages off without deleting them: Entrance and Results now return 404, are out of the footer and sitemap, and their tests skip. Home map stations EAPCET / POLYCET / ECET no longer link anywhere.
- Events: `/events` (redesigned 2026-12-15, see the end of this file; type + year, `?type=` / `?year=`) and `/events/[slug]` (photo grid + full-screen viewer, `?photo=3`).
- Migration `20261215000001_events.sql` (run after 20261214): `events` table + public Storage bucket `event-photos`. Publishing needs `photos_cleared` (everyone in the photos agreed; guardian for under-18s).
- How the office adds an event: see the comment at the top of that migration (row in `events`, photos in the Storage folder named like the slug, tick photos_cleared, then published).
- All site photos must be uploaded to Supabase Storage: the security policy (CSP) only allows images from the site and from Supabase.

## Page 07 Results: switched back on and redesigned, 2026-12-14

User sent Prompt 07 and its image again ("now design this page"). Replaces the 12 Dec note above for Results; Entrance stays off.

- `/results` is live and in the main menu as "AIE Results" (user request 2026-12-14): Programs · About · Skills · Careers · AIE Results · Events · Campus. Also in the footer and sitemap.
- Matched to `docs/references/AIE_07_Results_and_Notices.png`: split-flap seam on the board rows, "LINK SOON" in the Status column, name and marks on the podium blocks, year/exam filter beside the heading.
- "Show my result" is the dark button (light grey on a white card looked disabled). Grey Slate palette kept instead of navy/gold.
- Phones: reviews are a swipe row (no auto-slide); after a lookup the name scrolls clear of the header.
- All pages, phones under 420px: the Admission button is hidden in the header so the menu button fits. Admission stays in the menu and in the bottom bar (/programs has its own bar).
- Migration 20261214 is applied on the live Supabase project.

## Page 07 Results: only AIE's own exams, 2026-12-15

User request: remove the OU / JNTU / SBTET / TG BIE / BSE links completely, show results of exams held at the institute, complete the bottom part. This replaces S2 of Prompt 07 and its "hide when empty" rule for toppers and reviews.

- Migration `20261216000001_aie_exams.sql` (run after 20261215; applied on the live project, checked 2026-12-15). Drops `result_boards` (it only had the 5 seed rows), adds `aie_exams`, `test_scores.exam_id`, `score_uploads` (CSV inbox) and `settings.google_reviews_url`.
- How the office uploads a result: steps at the top of that migration. Marks stay hidden until the exam's status is `out`.
- Board: exam, class, date, AWAITED / RESULT OUT; "My score" jumps to the search. Marks are never listed publicly; the ID + date of birth + last 4 digits check is unchanged.
- `GET /api/results/exams` replaces `/api/results/boards`.
- No toppers: empty podium "To be announced". Reviews: shown on the page, no link to Google (user request 2026-12-15). Three real ones from ahmedsinstitute.in are built into `fallbacks.ts`; rows in `google_reviews` are added in front. Two more on the old site ("Mohammed Rasool _007", "Mohammed Aman Uddin_041") were left out: the names match staff. `settings.google_reviews_url` is unused. The row slides on its own with any number of reviews, on phones too (user request; replaces "more than 3" and "phones: no auto-slide").
- With no published exams the page shows "No exam results announced yet."

## Page 08 Campus Life: built 2026-12-15

- `/campus`, built to `docs/references/AIE_08_Campus_Life.png` (its navy / gold colours are used for the page content on user request; the shared header and footer stay Slate). In the sitemap.
- Migration `20261217000001_campus.sql` (run after 20261216; applied on the live project): `campus_media` table + public bucket `campus-media`. Publishing needs `consent_ok`. How the office adds photos and videos: top of that migration.
- User wants the page like the image now, so the train windows are on without photos. This replaces the "minimum 12 photos" rule in Prompt 08. Empty windows and tiles are striped frames with the scene name ("Computer lab", without the design's "PHOTO:" prefix); no stock photos.
- Desktop: the stage is `position: sticky` (not a GSAP pin) with a scrubbed timeline. Phones, tablets, touch laptops: swipe row. Reduced motion: windows in a grid.
- Title: white with a band of daylight on scroll; a row with `is_title` puts that photo / video inside the letters.
- The photo viewer moved to `src/components/ui/Lightbox.tsx`, shared by Events and Campus.
- Office to confirm: the four day-line texts and timings. Office owes: photos (6 windows + Moments), student video, consent records.

## Events page redesign: 2026-12-15

User request: "events page is looking too light, make it good looking with some animations". No design image exists for Events; this design is ours.

- Dark page. Hero: a hand of illustrated posters, one per kind of event (`EventArt.tsx`, `PosterDeck.tsx`). They are drawings, not photos, so the page looks full before any album is published. A poster with albums is the type filter; one without is a plain picture. "More events" appears only when an `other` event exists.
- Each kind of event has its own line colour (`typeColour` in `events.ts`, tokens only), used on the poster, the station and the album page.
- Albums are stations on a metro line (`EventLine.tsx`), newest first, with year labels; 12 at a time, then "Show more events". An event without photos shows its type's poster.
- Motion: posters deal in, drawings play for 5 seconds each time they come into view and then only on hover or focus, the line fills on scroll. Reduced motion: everything still and visible.
- `?type=` / `?year=` links work as before. The old wall with GSAP Flip is gone.

## Page 09 Admission & Contact: built 2026-12-15

- `/admission` (`?level=diploma&stream=cse` or `?level=diploma-cse`, `?interest=school|board|eapcet|ecet|polycet|semester|skill|guidance`, `?branch=`), built to `docs/references/AIE_09_Admission_and_Contact.png`. Page content uses the image's gold / navy, like Campus; header and footer stay Slate. In the sitemap. "Visit a branch" on About goes to `/admission#visit`.
- Migration `20261218000001_admission.sql` (run after 20261217; applied on the live project, checked 2026-12-15; safe to run twice): `settings.callback_time`, `settings.demo_slot`, `faqs` (6 questions, no answers, unpublished), Mehdipatnam switched on (also on Programs), `send_enquiry()`.
- `send_enquiry()` now serves every form: same mobile + name + request within 24 hours returns the old number; at most 3 new enquiries per mobile per day. The name is part of the duplicate check so two children on one parent's phone are both saved (Prompt 09 says mobile + interest only). Until the migration is run the API uses the older `submit_enquiry()`.
- Email to the office: `src/lib/notify.ts` (Resend), off until the three values in `.env.example` are set. It carries no name or mobile. There is no admin page yet: the office reads enquiries in the Supabase table.
- Differences from the prompt: "5 blanks" instead of "4 fields" (there are five); choices are chips on phones too; "Tap to confirm" on the demo bubble is left out (nothing behind it); the map picture is our own landmark sketch, and Google's map loads only on tap.
- The phone shows a "Draft" until the enquiry is really saved, then "Sent". It does not claim to be a WhatsApp auto-reply. "Also send on WhatsApp" appears once `settings.whatsapp` is set.
- Office to fill: call-back time, demo slot, WhatsApp number, branch timings, FAQ answers, Privacy Policy text (the form links to it and takes details of under-18s).
- Admission is only the button on the right of the header, not a link in the menu row (user decision 2026-12-15).

## Home page refresh: 2026-12-15

User request: check the home page and "add some your creativity also". The hero, chips, map and tested texts stay as built to `AIE_01_Home.png`; the rest below is ours.

- `--route` (registered in `tokens.css`) is the chosen line's colour. `StageProvider` sets it with `data-route-line`, and one 600 ms transition recolours the headline, chip, map, ticket section and last line together. Class 10 teal, Inter MPC coral, MEC / CEC amber, Diploma and B.E sky, Job skills violet. The Slate palette is unchanged.
- The four line cards have drawings (`LineArt.tsx`) instead of empty photo frames. A drawing plays three times for the chosen line when on screen, on hover / focus, and then rests. On phones the cards are drawing left, words right, and no longer overlap.
- The four lines join and run into a ticket (`RouteTicket.tsx`, `ticket.ts`): "I am at" changes the route everywhere, and "Start my admission" opens `/admission` with what is known filled in.
- "Today at AIE" has a clock with the real Hyderabad time and date. The board is part of the cached page (no Suspense), so it shows without JavaScript.
- Last section `LookAround.tsx`: Results, Events, Campus, About.
- Fixed: the route card covered "B.E / B.Tech" on 1200 to 1339 px screens; map labels sat on the tracks (`dx` in `data.ts`).

## Programs page refresh: 2026-12-15

User request: "in program page also add your creativity". The builder's logic, URL, fees, enquiry sheet and level tabs are unchanged; this is the look.

- The page and ticket take the chosen line's colour (`programLine()` in `catalog.ts`, same colours and `--route` as Home).
- From 1200px the ticket starts in the header, coming out of a printer slot, and sticks beside the builder. `.page` uses `overflow-x: clip` (not hidden) so sticky works. The notches are real cut-outs, because the ticket lies on dark and on light.
- Every branch / stream / board has a drawing (`StreamArt.tsx`, by slug), on its tile and stamped on the ticket. A stream added later without a drawing gets the open book.
- Steps are stops on a line: the number becomes a tick and the line fills when a step is done. The old labels "1 · BRANCH" are now plain headings.
- Timing cards have a night, day and laptop scene, and the clocks show the batch time before a choice too (they all said 12:00). The times are those of Prompt 02 (8:00, 9:00, 5:00).
- "I want all subjects" puts that on the ticket in one tap while the office has not listed subjects.
- Closing band "Not sure what to pick?" opens `/admission` with the level and branch filled in.
- The ticket comes down like a curtain when the page opens (`CurtainDrop.tsx`, user request 2026-12-15): about 1.9 s, once, CSS only. Tablets: when scrolled to. Phones have no ticket on the page (it opens from "View ticket"). Reduced motion: no curtain.

## About page: simple design kept, two leaders added (2026-12-15)

A colourful redesign (staircase, coloured cards) was tried and the user asked for the earlier simple design back. Do not add it again.

- Order: dark hero with the Chairman (text left, photo right) and the Managing Director (photo left, text right), then "Since 2015, one promise: move up." with mission and vision, the teachers' wall, the four highlights. The user asked for the hero format of `AIE_06_About_and_Faculty.png` (photo with an overlapping name plate) for both leaders, with their paragraphs in place of the "Since 2015" text: `LeaderProfile.tsx`.
- Er. Salman Ahmed is "Chairman" (Prompt 06 and the old site said "Chairman & MD", his desk plate says "Chairman"); Mr. Mohammed Rasool is "Managing Director". The latter is the faculty row with that role, so it is not repeated on the wall.
- Both texts (`CHAIRMAN_BIO`, `MD_BIO` in `about.ts`) are AIE's own from instructor.html on ahmedsinstitute.in, with small language fixes; "Prof." became "Er." to match the heading.
- Photos in `src/features/about/photos` come from the same page: `sir-img.svg` (cropped) and `MDsir.jpg` (only 460 x 460, so ask for a larger one; its blurred background was carried on to both sides to fit the wide frame). A consented photo on the faculty row replaces the Managing Director's.
- `settings.about_photo_url` (photo with students) shows as a wide picture under the hero once it is set.

## Typing on slow phones: 2026-12-15

Text typed before the page's JavaScript was ready was wiped (Programs subject, Admission name and mobile, Results ID, Careers search). Use `src/components/ui/TextInput.tsx` for any text box that is in the page from the start; it keeps that text. The Programs form is also no longer rebuilt when a link sets the level (`levelChanges` in `BuilderContext.tsx`). Covered by `tests/e2e/slow-phone.spec.ts`.

## Skills page in the site's look: 2026-12-18

User request: "our skills page is looking purely different from other pages ... make it match our website", creativity welcome. Courses, syllabus sheet, URLs and enquiry form are unchanged.

- Dark hero (the blueprint grid stays there only) and a light page, like Programs and About. The whole-page slate blueprint is gone.
- Each lane has its line colour and drawing, the same as the branches on Programs and About: Computer Science sky, Civil teal, Mechanical violet (`LANES` in `skills.ts`, `StreamArt`).
- `--route` follows the lane in the middle of the screen, so "Built by you.", the hero drawing's callout and the closing band change colour with it.
- Course cards are white, with a ruler of one tick per week (from the days). Hover / focus lifts the card and fills the ruler and the button in the lane colour.
- "Leave with proof" is now the closing band in the line colour, like "Not sure what to pick?" on Programs. The certificate stays a marked sample.
- Phones: two cards per row instead of a sideways swipe that cut cards off.

## Programs + Home changes: 2026-12-18 (user request)

Programs:
- Levels: School, Intermediate, Diploma, B.E / B.Tech, **Degree** (new). Intermediate streams are **MPC, CEC, BiPC** (MEC removed; old `stream=mec-cec` links open CEC). Degree has no courses yet: the office adds them in Table Editor -> streams; until then Degree asks "Tell us your course and subjects".
- **Diploma is a chain**: scheme (C24 / C26) -> branch -> semester -> subjects -> place. Later steps wait (dimmed, with a hint) until the earlier one is picked. Picking the semester puts that semester's **theory** subjects on the ticket; labs, electives (one of each A/B pair) and project work are listed under them, not added. A new branch swaps the subjects for that branch's. URL: `?level=diploma&sch=c24&stream=cse&sem=3`; a semester link without `s=` brings its theory subjects, `s=` (empty) keeps an emptied ticket empty.
- Syllabus: `src/features/programs/diplomaSyllabus.ts` (372 rows), read from the SBTET curriculum PDFs in the "Diploma Syllabus" folder: C24 semesters 1-5 for CSE, Civil, Mechanical, EEE, ECE, AI (semester 6 is only industrial training, left out); C26 1st year (year-wise, stored as semester 1; the C26 templates list semesters 3-5, add them when SBTET publishes the detailed syllabus). Theory = the first six rows of each semester's scheme table.
- Database: migration `20261219000001_diploma_syllabus.sql` (safe to run twice) adds `subjects.scheme / code / kind`, inserts every subject (fees empty = "Fee on request"), adds BiPC, switches MEC off, adds the Degree level, and `enquiries.scheme` (send_enquiry() stores it). Until it is run the site uses the built-in copy and the MPC/CEC/BiPC list (`src/lib/data/programs.ts`).
- Timing: only Degree asks (Day college or Tuition). School, Intermediate, Diploma and B.E have tuition, put on the ticket by itself (`LEVEL_TIMINGS` in `catalog.ts`). The Job-skill batch card is gone from Programs (courses stay on /skills). "Night tuition" is now "Tuition", "Day college forwarding" is "Day college".
- Fixed: in development (Strict Mode) a shared link lost its choices because the URL was written before it was read.

Home:
- The number strip counts up from 0 (each column rolls to its digit) every time, also when it is on screen at load (`RollingNumber`).
- The blue line card is "Diploma, B.E & Degree"; Intermediate shows MPC, CEC, BiPC; the map's MEC · CEC route is now "CEC" (route id `mec-cec` kept for old links).

### Same day, second round (user feedback)
- Subject cards are compact (64px high, 16px names).
- **Job Skills** is a level tab beside Degree (the user meant this by "add course beside B.E"): department (Computer Science / Civil / Mechanical) -> course, with the Skills page courses, fees (full course) and days (`withSkillCourses` in `catalog.ts`, read in `getProgramsCatalog`). Its timing is the job-skill batch, taken by itself.
- Syllabus is **subjects only** (no labs, drawing practicals or project work): 347 rows. C24 semesters 1-6 (6 = Industrial Training); C26 1st Year + semesters 3-6 from the C26 course templates (semesters 3-5: 5 subjects, semester 5 with electives A / B / C, semester 6 Industrial Training). Electives are listed for the student to pick, not added.
- The migration now loads the list into a temp table, upserts it and deletes rows that are no longer in it, so it can be re-run after any change (it had not been run yet on 2026-12-18).
- Note: plain `unzip` skipped the zip folders whose names have two spaces ("I YEAR  CE"); extract with Python's zipfile.
- Third round: semesters are one row of equal buttons (phones show just the number, the word "Semester" is still read out). **Nothing is ticked for the student**: they tap the subjects; "Select all" ticks every subject except the electives. (Replaces "theory subjects go on the ticket by themselves".)
- Fourth round: semester buttons shrink with the space ("Semester 8" -> "Sem 8" -> "8", container queries; full name in aria-label), so B.E's eight fit. School (SSC, ICSE, CBSE) and Intermediate (MPC, BiPC, CEC) have their standard board subjects (`boardSubjects.ts`, migration section 5; built-in copy while the database has none). B.E and Degree still ask "Tell us your subject".
- Fifth round: Degree = course (computer-related only: BCA, B.Sc Computer Science, B.Sc Data Science, B.Sc AI & ML, B.Com Computers; migration section 3) -> semester 1-6 -> typed subjects -> timing (day college / tuition) and place.

## Careers colours + Events videos: 2026-12-18

Careers (user: "add some of your creativity"): every branch group has its line colour (Software & IT sky, Core Engineering amber, Emerging Tech violet: `CATEGORY_LINE` in `careers.ts`). Stars, filter chips and the list tiles carry their group colour; the selected star shows the branch drawing (StreamArt) with its name under it; the headline, the link lines, the branch panel's head and the counselling line take the selected branch's colour (`--route`). The documents bag is a drawing that fills as documents are ticked and zips shut when all are packed.

Events (user: no photos or videos, only cards; everything must come from the admin later): albums can hold **videos** as well as photos (MP4 / WebM / MOV in the event's Storage folder; an image with the same name is the video's still). Cards and album pages count "12 photos · 2 videos"; video tiles have a play button and play in the viewer. Migration `20261220000001_event_videos.sql` lets the `event-photos` bucket take videos up to 50 MB. The album line and album pages are now on the light page (dark top with the posters stays), like the other pages.

## Dynamic website rule (user, 2026-12-18)

Everything the office may want to change must be editable from the website's admin login (built after these page updates), never by editing code. Already in the database: settings, branches, levels/streams/subjects (incl. the Diploma syllabus, board subjects, Degree courses), fees, batches, skill courses, career branches / counselling steps / documents, faculty, about photo, events + their photos/videos, campus media, AIE exams/results/toppers, reviews, notices, FAQs, enquiries.
Moved into the database on 2026-12-18 (migration `20261221000001_site_content.sql`, the code keeps the same values as fallback until it has run): About leaders (`leaders` table, photos in the new `site-media` bucket under `leaders/`, already uploaded), mission / vision / highlights (`settings`), Diploma schemes (`diploma_schemes`), timings per level (`levels.timings`), Home line cards (`home_lines`). A teacher whose name matches a leader is shown only in the leader's section.
Still in code (design copy, not office content): page headlines and short intros.

## Sample photos and videos: 2026-12-18

User: "add some dummy images or videos in events and images in campus page, will update from original in dynamic way". `scripts/sample-media.mjs add scripts/sample-media` uploaded 33 drawn pictures + 3 short videos (each marked SAMPLE on the picture, file names / event slugs start with `sample-`, texts say "Sample") into the real Storage buckets and rows: 3 events (workshop, seminar, celebration) and 16 campus items (6 windows, the title photo, 8 moments, 1 video). `node scripts/sample-media.mjs remove` deletes all of them and nothing else.
- Images from Supabase Storage are loaded directly by the browser (`STORAGE_IMAGE` in `src/lib/images.ts`): on NAT64 networks Next's optimizer treats Supabase as a private address and refuses them. Turning on `images.dangerouslyAllowLocalIP` would also fix it but was not done (needs the user's OK).
- The real-build e2e tests for Events and Campus now pass with or without content.

## About = the institute, Instructors = the people: 2026-12-18 (user request)

- **/about** is about the institute only, in its own words from ahmedsinstitute.in (About us, Vision, Mission, the four highlights with their lines, "a career building training institute"): hero with the promise and the tagline, AIE at a glance (since year, teachers -> /instructors, branches), Who we are, mission / vision, How we teach, What we teach (the Home line cards), the closing band. All texts are in `settings` (`about_tagline`, `about_intro`, `highlight_notes`, `career_text`, `mission`, `vision`, `highlights`); the code keeps the same words as fallback.
- **/instructors** (new, in the menu after About, footer, sitemap; the Home "Teachers" stop links here): the Chairman and the Managing Director (leaders table), "Our faculty" (teaching staff) with stream chips (School, Intermediate, Diploma, Engineering, EAPCET, BCA & Courses, `?stream=`), each card showing what the teacher takes per stream, and the Office team.
- Faculty list = "Faculty Stream-Wise Subjects & Incharge Roles" (2026-2027, the user's Excel): migration `20261222000001_instructors_about.sql` adds `faculty.slug / subjects / staff`, upserts 20 rows (16 teaching, 3 office, the MD as leader) and switches off rows not in the list (Mr. Affan). Built-in copy in `fallbacks.ts`.
- Names: the Excel's short names were used with "Mr."; existing spellings and qualifications kept where the person was already listed. Open with the office: full names (two "Mr. Sami", "Mr. Mirza" = Mr. Mirza Qayyum Baig?), Abdur vs Abdul Rahman, missing qualifications, photos.
- Header: with 8 links, screens 1200-1439px use tighter links and "Login · DPP" (still read as "Student Login · DPP").
- About, second pass (user: text too large, empty spaces): mission / vision in body text size; the hero's right side has the route (School, Intermediate, Diploma, B.E / Degree, Job skills; short labels on phones) above the numbers; "Who we are" has the motto card ("Join Us & Move Towards Excellence", from the institute's site); "Where to find us" shows both branches with Directions.
- Branch locations: Mehdipatnam's Google Maps pin (https://maps.app.goo.gl/Cwymz1LrXeQt9rtP8, sent 2026-12-18) saved in branches.map_url (live) and the fallback. The footer now lists every branch with a Directions link (`getBranches` in `src/lib/data/admission.ts`); Admission's Visit us uses the same row. Malakpet's pin (https://maps.app.goo.gl/bRXz9NGzeNvgxSaSA) saved the same way. Mehdipatnam's written address (Happy Scholars School, Asif Nagar Rd, Sri Ram Nagar Colony, MIGH Colony, Mehdipatnam, Hyderabad, Telangana 500006) saved the same way, so its live map now works. The phone/email row under Admission's Visit us was removed at the user's request (each branch card keeps its Call button; the footer keeps the contacts). Malakpet's own number (+91 81426 25611) saved in branches.phone (live) and the fallback; a branch's own number shows on its card on Admission and About. Mehdipatnam's own number (+91 81426 25311) saved the same way.

## Office team cards + toppers filter: 2026-12-19 (user request)

- Instructors: the office team uses the faculty wall's ID cards (clip, grey bar, photo or initials, name, role, qualification), with no filter or flip (`OfficeTeam.tsx`, rendered on the server).
- Results, "AIE toppers": Course (Diploma, Intermediate, ECET, EAPCET) and Branch filters beside the heading, then Year / Exam when there is a choice. Branches are the site's own Programs streams: Diploma and ECET use the Diploma branches; Intermediate uses MPC, CEC, BiPC; EAPCET uses MPC and BiPC (`TOPPER_COURSE_META`, `topperBranches` in `results.ts`). "All branches" with two rank 1s shows cards (with the branch name), not the podium. An empty choice shows the empty podium with "No Diploma · EEE toppers yet."
- Migration `20261223000001_toppers_filter.sql` (run after 20261222; safe to run twice): `toppers.course` and `toppers.branch`, rank unique per exam + year + course + branch, published needs a course. How the office fills them: top of the migration. Until it is run, the page reads toppers without them (none are published yet).

## Admin panel: built 2026-12-19 (user request)

Sign in at **/admin/login** (Supabase Auth, email + password). Only users with the `admin` role in `user_roles` get in. First login: `admin@ahmedsinstitute.in`, made with `node scripts/create-admin.mjs <email>` (prints a new random password; run again to reset a password or add another admin). Change the password after the first sign-in (Admin → Change password).

How it works:
- `src/proxy.ts` (Next 16's name for middleware): keeps the login fresh and sends visitors to /admin/login. Every admin page and server action checks the admin role again (`features/admin/auth.ts`), and RLS ("admins write …") has the final say. No service-role key is used by the website.
- **One list describes every editable table**: `src/features/admin/resources.ts` (fields, help texts, allowed values, list columns, filters, search). The list, add and change pages (`app/admin/(panel)/[resource]/…`) and the save action are built from it. A new column only needs a line there.
- Field types and their form <-> database rules: `features/admin/coerce.ts` (times in India time; lists one per line; paragraphs split by an empty line; skill syllabus "Week title | topic; topic"; Diploma semesters "3 | Semester 3"). Checked: pressing Save on any unchanged live row (5,477 values) changes nothing.
- Every save refreshes all public pages (`updateTag` on every cache tag), so changes show at once (checked on a production build).
- Uploads go straight from the browser to Supabase Storage with the admin's session (`UploadField.tsx`, `EventMedia.tsx`): site-media (leaders, faculty, toppers, About and Skills photos), campus-media, event-photos (albums: many files at once, delete, make cover). File names get a time prefix (keeps upload order, never overwrites). Removing a photo from a form leaves the old file in Storage.
- CSV imports: /admin/upload-results (students: upserted by aie_id, only the last 4 mobile digits kept; marks: into score_uploads, which the database checks and files) and /admin/import-syllabus (subjects matched by branch + scheme + semester + code, or name; nothing deleted).
- Database refusals (consent, publish rules, unique keys) are shown in plain words (`friendlyDbError`).
- Tests: `tests/unit/admin.test.ts`, `tests/e2e/admin.spec.ts` (closed to visitors, wrong password). Signed-in flows were checked by hand on 2026-12-19 (add / change / delete a notice, album upload and delete).

Also on 2026-12-19: phone links are never underlined (`a[href^="tel:"]` in globals.css); the office team comes before "Our faculty" on /instructors; Mr. Mohammed Aman's qualification is "DCSE, B.E (CSE), M.Tech (CSE)" (live, fallback and migration).

Still in code (by design, not office content): page headlines and short intros, page on/off switches (`ENABLED` in site.ts), colours and drawings.
To do in the Supabase dashboard: Authentication → Sign In / Providers → turn off "Allow new users to sign up" (a stranger who signs up gets no rights, but it keeps the user list clean).

## Hosting on Vercel: speed fixes, 2026-12-19

Measured on the live site (aie-new-website.vercel.app): pages were built in Washington (`X-Vercel-Id: bom1::iad1`) while Supabase is in Mumbai, so every page refresh and every admin click crossed the world several times; photos came straight from Supabase with `Cache-Control: private, no-cache` (never kept), 0.4–1.5 s each.
- `vercel.json`: `"regions": ["bom1"]` (Mumbai, next to the database).
- Photos: on Vercel (`VERCEL` set at build → `AIE_OPTIMIZE_IMAGES=1` in next.config.ts) every Storage photo goes through Next's image optimizer (resized, WebP, cached 31 days at the edge). Local builds still load them directly (NAT64 note above). One switch for all: `STORAGE_IMAGE` in `src/lib/images.ts`.
- Admin uploads are stored with a 1-year cache (unique file names, never overwritten); the sample script with 1 day.
