-- AIE: Events can have videos as well as photos (user request 2026-12-18).
-- Run after 20261219000001. Safe to run twice.
--
-- HOW THE OFFICE ADDS AN EVENT (until the admin panel does it from the website):
--  1. Table Editor > events > Insert row: title, slug (e.g. annual-day-2026), type, held_on, summary.
--  2. Storage > event-photos > a folder named exactly like the slug > drag the files in:
--       photos: JPG / PNG / WebP (under 2000 px wide is best)
--       videos: MP4 or WebM (up to 50 MB; short clips load faster).
--     To give a video a still picture, add an image with the same name: dance.jpg next to dance.mp4.
--     Everything shows in file-name order (01-..., 02-... to choose the order).
--  3. When everyone in the photos and videos has agreed (a guardian for under-18s), tick
--     photos_cleared, then tick published. The page updates within 5 minutes.

update storage.buckets
set allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'video/mp4', 'video/webm', 'video/quicktime'],
    file_size_limit = 52428800 -- 50 MB
where id = 'event-photos';

comment on column public.events.photos_cleared is 'Everyone in the photos and videos agreed (a guardian for under-18s).';
