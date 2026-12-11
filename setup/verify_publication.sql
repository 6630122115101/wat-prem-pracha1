-- Read-only. Run after migration 05. Compare expected and anonymous counts.
BEGIN;
SELECT 'halls' AS dataset, count(id) AS total, count(id) FILTER(WHERE active) AS expected FROM public.halls
UNION ALL SELECT 'services',count(id),count(id) FILTER(WHERE active) FROM public.services
UNION ALL SELECT 'funerals',count(id),count(id) FILTER(WHERE published AND status IN ('planned','active','completed')) FROM public.funerals
UNION ALL SELECT 'ceremonies',count(c.id),count(c.id) FILTER(WHERE c.published AND f.published AND f.status IN ('planned','active','completed')) FROM public.ceremonies c JOIN public.funerals f ON f.id=c.funeral_id
UNION ALL SELECT 'announcements',count(id),count(id) FILTER(WHERE published) FROM public.announcements
UNION ALL SELECT 'displays',count(id),count(id) FILTER(WHERE active) FROM public.displays;
SET LOCAL ROLE anon;
SELECT 'halls' AS dataset,count(id) AS anonymous_visible FROM public.halls
UNION ALL SELECT 'services',count(id) FROM public.services
UNION ALL SELECT 'funerals',count(id) FROM public.funerals
UNION ALL SELECT 'ceremonies',count(id) FROM public.ceremonies
UNION ALL SELECT 'announcements',count(id) FROM public.announcements
UNION ALL SELECT 'displays',count(id) FROM public.displays;
ROLLBACK;
