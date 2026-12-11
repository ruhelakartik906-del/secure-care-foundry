
ALTER TABLE public.cms_blog_posts ADD COLUMN IF NOT EXISTS edited boolean NOT NULL DEFAULT false, ADD COLUMN IF NOT EXISTS deleted_at timestamptz, ADD COLUMN IF NOT EXISTS code_slug text;
ALTER TABLE public.cms_products ADD COLUMN IF NOT EXISTS overrides jsonb NOT NULL DEFAULT '{}'::jsonb, ADD COLUMN IF NOT EXISTS data jsonb NOT NULL DEFAULT '{}'::jsonb, ADD COLUMN IF NOT EXISTS edited boolean NOT NULL DEFAULT false;
ALTER TABLE public.cms_locations ADD COLUMN IF NOT EXISTS overrides jsonb NOT NULL DEFAULT '{}'::jsonb, ADD COLUMN IF NOT EXISTS data jsonb NOT NULL DEFAULT '{}'::jsonb, ADD COLUMN IF NOT EXISTS edited boolean NOT NULL DEFAULT false;
ALTER TABLE public.cms_pages ADD COLUMN IF NOT EXISTS overrides jsonb NOT NULL DEFAULT '{}'::jsonb, ADD COLUMN IF NOT EXISTS edited boolean NOT NULL DEFAULT false;
ALTER TABLE public.cms_site_settings ADD COLUMN IF NOT EXISTS gst_number text, ADD COLUMN IF NOT EXISTS secondary_email text, ADD COLUMN IF NOT EXISTS edited boolean NOT NULL DEFAULT false;
ALTER TABLE public.redirects ADD COLUMN IF NOT EXISTS enabled boolean NOT NULL DEFAULT true;

CREATE TABLE public.media_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  path text NOT NULL UNIQUE,
  url text NOT NULL,
  alt text NOT NULL CHECK (length(btrim(alt)) > 0),
  width integer, height integer, size_bytes integer,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.media_assets TO authenticated;
GRANT ALL ON public.media_assets TO service_role;
ALTER TABLE public.media_assets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff read media" ON public.media_assets FOR SELECT TO authenticated USING ((select public.is_staff((select auth.uid()))));
CREATE POLICY "Staff add media" ON public.media_assets FOR INSERT TO authenticated WITH CHECK ((select public.is_staff((select auth.uid()))));
CREATE POLICY "Staff update media" ON public.media_assets FOR UPDATE TO authenticated USING ((select public.is_staff((select auth.uid())))) WITH CHECK ((select public.is_staff((select auth.uid()))));
CREATE POLICY "Staff delete media" ON public.media_assets FOR DELETE TO authenticated USING ((select public.is_staff((select auth.uid()))));

CREATE TABLE public.staff_invites (
  email text PRIMARY KEY,
  role public.app_role NOT NULL DEFAULT 'content_manager',
  invited_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.staff_invites TO authenticated;
GRANT ALL ON public.staff_invites TO service_role;
ALTER TABLE public.staff_invites ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read invites" ON public.staff_invites FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));

-- Only the owner or an invited email may create an account.
CREATE OR REPLACE FUNCTION public.restrict_signup_to_owner() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF lower(coalesce(NEW.email, '')) <> 'unicaremedical2023@gmail.com'
     AND NOT EXISTS (SELECT 1 FROM public.staff_invites WHERE email = lower(coalesce(NEW.email, ''))) THEN
    RAISE EXCEPTION 'Sign-up is not open for this email address' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $$;

-- Dashboard saves are marked so the website build knows which rows replace the built-in text.
CREATE OR REPLACE FUNCTION public.mark_cms_edited() RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF auth.uid() IS NOT NULL THEN NEW.edited := true; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER cms_blog_posts_edited BEFORE INSERT OR UPDATE ON public.cms_blog_posts FOR EACH ROW EXECUTE FUNCTION public.mark_cms_edited();
CREATE TRIGGER cms_products_edited BEFORE INSERT OR UPDATE ON public.cms_products FOR EACH ROW EXECUTE FUNCTION public.mark_cms_edited();
CREATE TRIGGER cms_locations_edited BEFORE INSERT OR UPDATE ON public.cms_locations FOR EACH ROW EXECUTE FUNCTION public.mark_cms_edited();
CREATE TRIGGER cms_pages_edited BEFORE INSERT OR UPDATE ON public.cms_pages FOR EACH ROW EXECUTE FUNCTION public.mark_cms_edited();
CREATE TRIGGER cms_site_settings_edited BEFORE INSERT OR UPDATE ON public.cms_site_settings FOR EACH ROW EXECUTE FUNCTION public.mark_cms_edited();

-- Slug redirects are now offered in the editor instead of being created silently.
DROP TRIGGER IF EXISTS cms_blog_posts_slug_redirect ON public.cms_blog_posts;
DROP TRIGGER IF EXISTS cms_products_slug_redirect ON public.cms_products;
DROP TRIGGER IF EXISTS cms_locations_slug_redirect ON public.cms_locations;

-- Activity log for every dashboard save.
CREATE OR REPLACE FUNCTION public.log_admin_activity() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE j jsonb; lbl text; rid text; act text;
BEGIN
  IF auth.uid() IS NULL THEN RETURN NULL; END IF;
  IF TG_OP = 'DELETE' THEN j := to_jsonb(OLD); ELSE j := to_jsonb(NEW); END IF;
  lbl := coalesce(j->>'title', j->>'name', j->>'client_name', j->>'from_path', j->>'alt', j->>'slug', j->>'role', j->>'id');
  rid := j->>'id';
  act := lower(TG_OP);
  IF TG_OP = 'UPDATE' AND (j ? 'deleted_at') AND j->>'deleted_at' IS NOT NULL AND to_jsonb(OLD)->>'deleted_at' IS NULL THEN act := 'deleted'; END IF;
  INSERT INTO public.admin_activity (user_id, action, entity, entity_id, label)
  VALUES (auth.uid(), act, TG_TABLE_NAME, CASE WHEN rid ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN rid::uuid END, left(lbl, 200));
  RETURN NULL;
END $$;
CREATE TRIGGER cms_pages_activity AFTER INSERT OR UPDATE OR DELETE ON public.cms_pages FOR EACH ROW EXECUTE FUNCTION public.log_admin_activity();
CREATE TRIGGER cms_site_settings_activity AFTER INSERT OR UPDATE OR DELETE ON public.cms_site_settings FOR EACH ROW EXECUTE FUNCTION public.log_admin_activity();
CREATE TRIGGER redirects_activity AFTER INSERT OR UPDATE OR DELETE ON public.redirects FOR EACH ROW EXECUTE FUNCTION public.log_admin_activity();
CREATE TRIGGER blog_categories_activity AFTER INSERT OR UPDATE OR DELETE ON public.blog_categories FOR EACH ROW EXECUTE FUNCTION public.log_admin_activity();
CREATE TRIGGER media_assets_activity AFTER INSERT OR UPDATE OR DELETE ON public.media_assets FOR EACH ROW EXECUTE FUNCTION public.log_admin_activity();
CREATE TRIGGER user_roles_activity AFTER INSERT OR UPDATE OR DELETE ON public.user_roles FOR EACH ROW EXECUTE FUNCTION public.log_admin_activity();
GRANT ALL ON public.admin_activity TO service_role;
CREATE INDEX IF NOT EXISTS admin_activity_created_at_idx ON public.admin_activity (created_at DESC);

-- Staff can work on enquiries; deleting stays with administrators.
DROP POLICY "Admins read enquiries" ON public.enquiries;
DROP POLICY "Admins update enquiries" ON public.enquiries;
CREATE POLICY "Staff read enquiries" ON public.enquiries FOR SELECT TO authenticated USING ((select public.is_staff((select auth.uid()))));
CREATE POLICY "Staff update enquiries" ON public.enquiries FOR UPDATE TO authenticated USING ((select public.is_staff((select auth.uid())))) WITH CHECK ((select public.is_staff((select auth.uid()))));

-- Categories: visitors only see those used by a published post.
DROP POLICY "Categories are public" ON public.blog_categories;
CREATE POLICY "Categories of published posts are public" ON public.blog_categories FOR SELECT TO anon
  USING (EXISTS (SELECT 1 FROM public.cms_blog_posts p WHERE p.category = blog_categories.name AND p.status = 'published' AND p.deleted_at IS NULL AND (p.published_at IS NULL OR p.published_at <= now())));
CREATE POLICY "Staff and readers see categories" ON public.blog_categories FOR SELECT TO authenticated
  USING ((select public.is_staff((select auth.uid()))) OR EXISTS (SELECT 1 FROM public.cms_blog_posts p WHERE p.category = blog_categories.name AND p.status = 'published' AND p.deleted_at IS NULL AND (p.published_at IS NULL OR p.published_at <= now())));

-- Trashed posts are never public.
DROP POLICY "Published blogs are public" ON public.cms_blog_posts;
CREATE POLICY "Published blogs are public" ON public.cms_blog_posts FOR SELECT TO anon USING (status = 'published' AND deleted_at IS NULL AND (published_at IS NULL OR published_at <= now()));
DROP POLICY "Blogs visible to users and staff" ON public.cms_blog_posts;
CREATE POLICY "Blogs visible to users and staff" ON public.cms_blog_posts FOR SELECT TO authenticated USING ((status = 'published' AND deleted_at IS NULL AND (published_at IS NULL OR published_at <= now())) OR (select public.is_staff((select auth.uid()))));

-- Media bucket files: staff manage, everyone can open the public file URL.
CREATE POLICY "Staff list media files" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'media' AND (select public.is_staff((select auth.uid()))));
CREATE POLICY "Staff upload media files" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'media' AND (select public.is_staff((select auth.uid()))));
CREATE POLICY "Staff update media files" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'media' AND (select public.is_staff((select auth.uid())))) WITH CHECK (bucket_id = 'media' AND (select public.is_staff((select auth.uid()))));
CREATE POLICY "Staff delete media files" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'media' AND (select public.is_staff((select auth.uid()))));

-- Published content for the website build (nothing unpublished or private).
CREATE OR REPLACE FUNCTION public.cms_public_snapshot() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  WITH posts AS (
    SELECT b.*, (b.status = 'published' AND b.deleted_at IS NULL AND (b.published_at IS NULL OR b.published_at <= now())) AS live
    FROM public.cms_blog_posts b WHERE b.edited
  )
  SELECT jsonb_build_object(
    'generatedAt', now(),
    'blogs', (SELECT coalesce(jsonb_agg(jsonb_build_object(
        'slug', slug, 'title', title, 'excerpt', excerpt, 'sections', content, 'html', content_html, 'category', category, 'author', author,
        'image', featured_image_url, 'imageAlt', featured_image_alt, 'relatedProducts', related_product_slugs, 'faqs', faqs,
        'metaTitle', meta_title, 'metaDescription', meta_description, 'canonical', canonical_url, 'noindex', NOT robots_index,
        'publishedAt', to_char(coalesce(published_at, created_at) AT TIME ZONE 'UTC', 'YYYY-MM-DD'), 'updatedAt', to_char(updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD')
      ) ORDER BY coalesce(published_at, created_at) DESC), '[]'::jsonb) FROM posts WHERE live),
    'removedBlogs', (SELECT coalesce(jsonb_agg(code_slug), '[]'::jsonb) FROM posts WHERE code_slug IS NOT NULL AND (NOT live OR slug <> code_slug)),
    'overrides', (SELECT coalesce(jsonb_agg(o), '[]'::jsonb) FROM (
        SELECT overrides AS o FROM public.cms_pages WHERE edited
        UNION ALL SELECT overrides FROM public.cms_products WHERE edited
        UNION ALL SELECT overrides FROM public.cms_locations WHERE edited) x),
    'pageDates', (SELECT coalesce(jsonb_object_agg(path, d), '{}'::jsonb) FROM (
        SELECT slug AS path, to_char(updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS d FROM public.cms_pages WHERE edited AND slug LIKE '/%'
        UNION ALL SELECT '/products/' || slug, to_char(updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') FROM public.cms_products WHERE edited
        UNION ALL SELECT slug, to_char(updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') FROM public.cms_locations WHERE edited AND slug LIKE '/%') y),
    'settings', (SELECT to_jsonb(s) - 'updated_at' - 'edited' - 'id' FROM public.cms_site_settings s WHERE s.id = 'main' AND s.edited),
    'testimonials', (SELECT coalesce(jsonb_agg(jsonb_build_object('id', id, 'client_name', client_name, 'designation', designation, 'company', company, 'city', city, 'testimonial', testimonial, 'rating', rating) ORDER BY sort_order, created_at), '[]'::jsonb) FROM public.cms_testimonials WHERE published),
    'redirects', (SELECT coalesce(jsonb_agg(jsonb_build_object('from', from_path, 'to', to_path, 'code', status_code) ORDER BY from_path), '[]'::jsonb) FROM public.redirects WHERE enabled)
  )
$$;
REVOKE EXECUTE ON FUNCTION public.cms_public_snapshot() FROM public;
GRANT EXECUTE ON FUNCTION public.cms_public_snapshot() TO anon, authenticated, service_role;

-- Number of dashboard saves since the website was last built (staff only).
CREATE OR REPLACE FUNCTION public.cms_pending_changes(_since timestamptz) RETURNS integer LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT CASE WHEN public.is_staff(auth.uid()) THEN (SELECT count(*)::int FROM public.admin_activity
    WHERE created_at > _since AND entity IN ('cms_blog_posts','cms_pages','cms_products','cms_locations','cms_site_settings','cms_testimonials','redirects','blog_categories')) ELSE 0 END
$$;
REVOKE EXECUTE ON FUNCTION public.cms_pending_changes(timestamptz) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.cms_pending_changes(timestamptz) TO authenticated, service_role;
