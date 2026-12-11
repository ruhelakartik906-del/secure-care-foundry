CREATE OR REPLACE FUNCTION public.restrict_signup_to_owner()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF lower(coalesce(NEW.email, '')) <> 'unicaremedical2023@gmail.com' THEN
    RAISE EXCEPTION 'Sign-up is not open for this email address' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.restrict_signup_to_owner() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.grant_owner_admin_role()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.email_confirmed_at IS NOT NULL AND lower(coalesce(NEW.email, '')) = 'unicaremedical2023@gmail.com' THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin'::public.app_role) ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.grant_owner_admin_role() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS app_restrict_signup_to_owner ON auth.users;
CREATE TRIGGER app_restrict_signup_to_owner BEFORE INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.restrict_signup_to_owner();
DROP TRIGGER IF EXISTS app_grant_owner_admin_role ON auth.users;
CREATE TRIGGER app_grant_owner_admin_role AFTER INSERT OR UPDATE OF email_confirmed_at, email ON auth.users FOR EACH ROW EXECUTE FUNCTION public.grant_owner_admin_role();