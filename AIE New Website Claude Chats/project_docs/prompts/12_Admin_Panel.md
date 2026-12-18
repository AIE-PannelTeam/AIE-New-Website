# PROMPT 12: Admin Panel (website ko "dynamic" yahi banata hai)
Route `/admin` (login + role, `noindex`) · Iska design image nahi hai: saaf, tez, kaam wala UI banao (animation lagbhag nahi)

**Banane ka order:** Phase 1 me Login, Enquiries, Programs & Fees, Branches, Notices, Settings. Baaki modules apne public page ke saath.

## Users aur roles
| Role | Kya kar sakta hai |
|---|---|
| admin | sab, users banana, delete |
| counsellor | enquiries, demo, follow-up |
| content | notices, gallery, faculty, courses, reviews |
| faculty | DPP questions, tests, marks (apne subject) |
Permissions server aur database (RLS) dono par, sirf button chhupana kaafi nahi.

## Dashboard
Aaj ki new enquiries, aaj ke follow-ups, overdue follow-ups (laal), is mahine funnel New → Called → Demo → Joined → Lost, branch aur source page wise count, content jisme data missing hai (fee, exam date, link).

## Modules
1. **Enquiries:** table + kanban; filter branch, status, interest, date, assigned; detail me timeline (call note, status change); follow-up date; assign; "Call" aur "WhatsApp" buttons; duplicate mobile warning; Excel export. Lost ka reason dropdown. Delete sirf admin.
2. **Programs & Fees:** level → stream → subject; fee + unit; active toggle; bulk fee edit; Excel import (preview + errors dikha kar, phir confirm).
3. **Batches:** type, branch, start date, days, time, seats.
4. **Skill courses:** fields + week-wise syllabus editor.
5. **Exams:** date (IST), fee, chapters aur priority, official links.
6. **Notices:** type, title, date, status, link, publish from/to, preview jaisa board par dikhega.
7. **Result links:** board, URL (test button), status.
8. **Toppers & Reviews:** consent upload/record zaroori; bina consent publish disabled.
9. **Faculty:** photo crop, order drag, "ask me about".
10. **Careers content:** branches, counselling steps, documents.
11. **Gallery:** bulk upload, auto compress, category, alt text required, consent tick.
12. **DPP bank:** question editor (KaTeX preview), Excel bulk import template, status draft → verified → published; banane wala khud verify na kare; schedule by date aur batch.
13. **Students & Tests:** student add / Excel import, batch, marks entry, publish.
14. **Settings:** phones, WhatsApp number (ek hi jagah se poori site), email, social, branches, default home route, feature flags.
15. **Audit log:** kisne, kab, kya badla (fees aur marks me purani aur nayi value).

## UX rules
- Har form: save feedback, validation, unsaved changes warning
- Delete = confirm + soft delete (30 din restore)
- Save ke baad public page turant revalidate
- Mobile par enquiries aur notices poori tarah chalein
- English UI, simple words (non-technical staff chalayega)

## Checklist
- [ ] Fee badalne par public page update
- [ ] Counsellor fees nahi badal sakta (API se bhi)
- [ ] Excel import galat row par poora data kharab nahi karta
- [ ] Har important change audit log me
- [ ] Backup aur restore tested
- [ ] Ek non-technical staff bina madad ke notice post kar le
