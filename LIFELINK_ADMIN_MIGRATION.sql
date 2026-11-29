-- LIFE LINK Admin + account suspension migration
-- Run once in Supabase SQL Editor using the project owner account.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_suspended boolean NOT NULL DEFAULT false;

-- SECURITY DEFINER helpers avoid recursive RLS checks.
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = auth.uid() AND p.role = 'Admin' AND p.is_suspended = false
  );
$$;

CREATE OR REPLACE FUNCTION public.is_active_account()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = auth.uid() AND p.is_suspended = false
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_active_account() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_active_account() TO authenticated;

-- Ensure suspended accounts cannot continue using authenticated data APIs.
-- Restrictive policies combine with the existing table-specific policies.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'profiles','institutions','blood_requests','donor_availability',
    'donor_responses','notifications','blood_inventory','blood_inventory_batches',
    'blood_donations','blood_distributions','request_status_history'
  ] LOOP
    IF to_regclass('public.' || t) IS NOT NULL THEN
      EXECUTE format('DROP POLICY IF EXISTS active_account_required ON public.%I', t);
      EXECUTE format(
        'CREATE POLICY active_account_required ON public.%I AS RESTRICTIVE FOR ALL TO authenticated USING (public.is_active_account()) WITH CHECK (public.is_active_account())',
        t
      );
    END IF;
  END LOOP;
END $$;

-- Admin can inspect all institutions and blood requests.
DROP POLICY IF EXISTS admin_view_all_institutions ON public.institutions;
CREATE POLICY admin_view_all_institutions ON public.institutions
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS admin_view_all_blood_requests ON public.blood_requests;
CREATE POLICY admin_view_all_blood_requests ON public.blood_requests
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS admin_view_activity_logs ON public.admin_activity_logs;
CREATE POLICY admin_view_activity_logs ON public.admin_activity_logs
  FOR SELECT TO authenticated USING (public.is_admin());

GRANT SELECT ON public.institutions, public.blood_requests, public.admin_activity_logs TO authenticated;

-- List user accounts without exposing auth.users directly to the browser.
CREATE OR REPLACE FUNCTION public.admin_list_users()
RETURNS TABLE (
  id uuid,
  full_name text,
  role text,
  email text,
  is_suspended boolean,
  created_at timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Administrator access required';
  END IF;

  RETURN QUERY
  SELECT p.id, p.full_name, p.role, u.email,
         COALESCE(p.is_suspended, false), p.created_at
  FROM public.profiles p
  LEFT JOIN auth.users u ON u.id = p.id
  ORDER BY p.created_at DESC;
END;
$$;

-- Approve/reject a Hospital or Blood Bank registration.
CREATE OR REPLACE FUNCTION public.admin_review_institution(
  p_institution_id uuid,
  p_decision text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE v_institution public.institutions%ROWTYPE;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Administrator access required';
  END IF;
  IF p_decision NOT IN ('Verified', 'Rejected') THEN
    RAISE EXCEPTION 'Decision must be Verified or Rejected';
  END IF;

  SELECT * INTO v_institution
  FROM public.institutions
  WHERE id = p_institution_id
  FOR UPDATE;

  IF NOT FOUND THEN RAISE EXCEPTION 'Institution not found'; END IF;
  IF v_institution.type NOT IN ('Hospital', 'Blood Bank') THEN
    RAISE EXCEPTION 'Only Hospitals and Blood Banks can be reviewed';
  END IF;

  UPDATE public.institutions
  SET verification_status = p_decision, updated_at = now()
  WHERE id = p_institution_id;

  INSERT INTO public.admin_activity_logs
    (admin_id, action, target_type, target_id, details)
  VALUES
    (auth.uid(), 'Institution ' || lower(p_decision),
     'institution', p_institution_id,
     jsonb_build_object('institution_name', v_institution.name,
                        'institution_type', v_institution.type,
                        'decision', p_decision));

  RETURN jsonb_build_object('success', true, 'institution_id', p_institution_id,
                            'verification_status', p_decision);
END;
$$;

-- Suspend/reactivate Donor and Receiver accounts. Admins cannot suspend themselves
-- or other Admin accounts through this operation.
CREATE OR REPLACE FUNCTION public.admin_set_user_suspension(
  p_user_id uuid,
  p_suspend boolean
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE v_profile public.profiles%ROWTYPE;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Administrator access required';
  END IF;
  IF p_user_id = auth.uid() THEN
    RAISE EXCEPTION 'You cannot suspend your own administrator account';
  END IF;

  SELECT * INTO v_profile
  FROM public.profiles
  WHERE id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN RAISE EXCEPTION 'User not found'; END IF;
  IF v_profile.role NOT IN ('Donor', 'Receiver') THEN
    RAISE EXCEPTION 'Only Donor and Receiver accounts can be suspended here';
  END IF;

  UPDATE public.profiles
  SET is_suspended = p_suspend, updated_at = now()
  WHERE id = p_user_id;

  INSERT INTO public.admin_activity_logs
    (admin_id, action, target_type, target_id, details)
  VALUES
    (auth.uid(), CASE WHEN p_suspend THEN 'User suspended' ELSE 'User reactivated' END,
     'user', p_user_id,
     jsonb_build_object('full_name', v_profile.full_name,
                        'role', v_profile.role,
                        'is_suspended', p_suspend));

  RETURN jsonb_build_object('success', true, 'user_id', p_user_id,
                            'is_suspended', p_suspend);
END;
$$;

REVOKE ALL ON FUNCTION public.admin_list_users() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_review_institution(uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_set_user_suspension(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_users() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_review_institution(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_user_suspension(uuid, boolean) TO authenticated;

-- IMPORTANT: register a normal account first, then promote its profile manually
-- in SQL Editor after verifying its email:
-- UPDATE public.profiles SET role = 'Admin' WHERE id = 'YOUR_AUTH_USER_UUID';
-- Never add Admin as a public registration option.
