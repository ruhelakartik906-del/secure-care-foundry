DROP POLICY IF EXISTS "Page content is public" ON public.cms_pages;
REVOKE SELECT ON public.cms_pages FROM anon;
CREATE POLICY "Staff read page content" ON public.cms_pages FOR SELECT TO authenticated USING ((select public.is_staff((select auth.uid()))));