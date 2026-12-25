-- 1. Team members may edit their own profile row (RLS "own profile write"), but
--    must not re-activate themselves or change the email used for sign-in.
--    Service-role calls from the app server (auth.uid() IS NULL) and super
--    admins are unaffected.
CREATE OR REPLACE FUNCTION public.guard_profile_self_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL
     AND NOT public.has_role(auth.uid(), 'admin')
     AND (NEW.active IS DISTINCT FROM OLD.active OR NEW.email IS DISTINCT FROM OLD.email) THEN
    RAISE EXCEPTION 'Only a super admin can change account access or sign-in email.'
      USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_guard_self_update ON public.profiles;
CREATE TRIGGER profiles_guard_self_update
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_self_update();

-- 2. Visitors can only read published product rows, so an unpublished override
--    of a built-in machine was invisible to them and the built-in version kept
--    showing. Expose just the slugs of hidden products so the site can hide them.
CREATE OR REPLACE FUNCTION public.hidden_product_slugs()
RETURNS SETOF text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT slug FROM public.products WHERE published = false AND slug IS NOT NULL;
$$;

REVOKE ALL ON FUNCTION public.hidden_product_slugs() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.hidden_product_slugs() TO anon, authenticated;
