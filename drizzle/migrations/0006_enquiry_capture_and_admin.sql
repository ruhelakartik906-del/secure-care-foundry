ALTER TABLE public.enquiries ADD COLUMN IF NOT EXISTS deleted_at timestamptz;

CREATE INDEX IF NOT EXISTS enquiries_created_at_idx ON public.enquiries (created_at DESC);
CREATE INDEX IF NOT EXISTS enquiries_phone_created_idx ON public.enquiries (phone, created_at DESC);

GRANT INSERT ON public.enquiries TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON public.enquiries TO authenticated;
GRANT ALL ON public.enquiries TO service_role;
GRANT SELECT ON public.user_roles TO authenticated;
GRANT SELECT ON public.admin_activity TO authenticated;

DROP POLICY IF EXISTS "Anyone can submit enquiries" ON public.enquiries;
CREATE POLICY "Anyone can submit enquiries" ON public.enquiries FOR INSERT TO anon, authenticated
  WITH CHECK (status = 'new'::public.enquiry_status AND internal_notes IS NULL AND deleted_at IS NULL);

DROP POLICY IF EXISTS "Admins update enquiries" ON public.enquiries;
CREATE POLICY "Admins update enquiries" ON public.enquiries FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE OR REPLACE FUNCTION public.guard_enquiry_insert()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c integer;
BEGIN
  NEW.name := btrim(NEW.name);
  NEW.phone := btrim(NEW.phone);
  NEW.email := nullif(btrim(coalesce(NEW.email, '')), '');
  NEW.status := 'new';
  NEW.internal_notes := NULL;
  NEW.deleted_at := NULL;
  NEW.created_at := now();
  IF NEW.phone !~ '^[0-9+() -]{6,20}$' THEN RAISE EXCEPTION 'invalid phone' USING ERRCODE = '22023'; END IF;
  IF NEW.email IS NOT NULL AND NEW.email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' THEN RAISE EXCEPTION 'invalid email' USING ERRCODE = '22023'; END IF;
  IF char_length(coalesce(NEW.source, '')) > 60
     OR char_length(coalesce(NEW.project_type, '')) > 300
     OR char_length(coalesce(NEW.referrer, '')) > 500
     OR char_length(coalesce(NEW.landing_page, '')) > 500
     OR char_length(coalesce(NEW.utm_source, '')) > 300 OR char_length(coalesce(NEW.utm_medium, '')) > 300
     OR char_length(coalesce(NEW.utm_campaign, '')) > 300 OR char_length(coalesce(NEW.utm_term, '')) > 300
     OR char_length(coalesce(NEW.utm_content, '')) > 300
     OR char_length(coalesce(NEW.gclid, '')) > 300 OR char_length(coalesce(NEW.gbraid, '')) > 300
     OR char_length(coalesce(NEW.wbraid, '')) > 300 OR char_length(coalesce(NEW.fbclid, '')) > 300
     OR char_length(coalesce(NEW.fbp, '')) > 300 OR char_length(coalesce(NEW.fbc, '')) > 400
  THEN RAISE EXCEPTION 'field too long' USING ERRCODE = '22023'; END IF;
  SELECT count(*) INTO c FROM public.enquiries WHERE phone = NEW.phone AND created_at > now() - interval '10 minutes';
  IF c >= 3 THEN RAISE EXCEPTION 'too many enquiries' USING ERRCODE = '54000'; END IF;
  SELECT count(*) INTO c FROM public.enquiries WHERE created_at > now() - interval '10 minutes';
  IF c >= 40 THEN RAISE EXCEPTION 'too many enquiries' USING ERRCODE = '54000'; END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.guard_enquiry_insert() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS enquiries_guard_insert ON public.enquiries;
CREATE TRIGGER enquiries_guard_insert BEFORE INSERT ON public.enquiries FOR EACH ROW EXECUTE FUNCTION public.guard_enquiry_insert();

CREATE OR REPLACE FUNCTION public.log_enquiry_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.admin_activity (user_id, action, entity, entity_id, label)
    VALUES (auth.uid(), 'status_changed', 'enquiries', NEW.id, NEW.name || ': ' || OLD.status::text || ' -> ' || NEW.status::text);
  END IF;
  IF NEW.deleted_at IS NOT NULL AND OLD.deleted_at IS NULL THEN
    INSERT INTO public.admin_activity (user_id, action, entity, entity_id, label)
    VALUES (auth.uid(), 'deleted', 'enquiries', NEW.id, NEW.name);
  END IF;
  RETURN NULL;
END $$;
REVOKE EXECUTE ON FUNCTION public.log_enquiry_change() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS enquiries_activity ON public.enquiries;
CREATE TRIGGER enquiries_activity AFTER UPDATE ON public.enquiries FOR EACH ROW EXECUTE FUNCTION public.log_enquiry_change();