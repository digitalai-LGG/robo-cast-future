-- The products row for 4-pillar-wax-injector still holds the retired soluble-wax
-- copy (tagline "Plug-and-play 4-pillar soluble-wax injection from 12T to 100T").
-- A published row overrides the source-controlled catalogue entry, so the live
-- page kept showing the old text. The verified standard-wax entry now lives in
-- src/content/site-data.ts, so remove the stale override and let it be served.
-- Safe to re-run: deleting an already-missing row changes nothing.
DELETE FROM public.products WHERE slug = '4-pillar-wax-injector';
