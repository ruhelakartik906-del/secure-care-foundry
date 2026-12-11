CREATE POLICY "Anyone can open media files" ON storage.objects FOR SELECT TO anon USING (bucket_id = 'media');

CREATE OR REPLACE FUNCTION public.owner_account_exists() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT EXISTS (SELECT 1 FROM auth.users WHERE lower(email) = 'unicaremedical2023@gmail.com')
$$;
REVOKE EXECUTE ON FUNCTION public.owner_account_exists() FROM public;
GRANT EXECUTE ON FUNCTION public.owner_account_exists() TO anon, authenticated, service_role;