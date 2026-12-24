-- AIE: WhatsApp number and no prices on the website, 2026-12-24 (user request). Safe to run twice.
--   1. WhatsApp: the Malakpet number (confirmed by the user). Every WhatsApp button on the site
--      (admission, Programs ticket, Skills, Careers, Instructors, footer, floating button) uses it.
--      Only set when empty, so a number the office typed in the admin panel is kept.
--   2. Prices are not shown on the website any more: the fees question of the Admission FAQ,
--      never answered, is removed. Fee columns stay in the database for the office.

update public.settings set whatsapp = '+918142625611'
where id = 1 and (whatsapp is null or whatsapp = '');

delete from public.faqs
where question = 'How much are the fees?' and (answer is null or answer = '');
