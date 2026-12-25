-- Audit trail for the admin panel: who changed what, when, with old and new values.
-- Content tables are logged by triggers, so every write is captured whichever
-- screen or API made it. Team changes run through server functions with the
-- service role and are logged by those functions with the verified requester.
CREATE TABLE IF NOT EXISTS public.admin_activity_log (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  actor_id uuid,
  actor_email text,
  actor_name text,
  action text NOT NULL CHECK (action IN ('create', 'update', 'delete')),
  table_name text NOT NULL,
  record_id text,
  record_label text,
  changes jsonb NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS admin_activity_log_occurred_idx
  ON public.admin_activity_log (occurred_at DESC);
CREATE INDEX IF NOT EXISTS admin_activity_log_table_idx
  ON public.admin_activity_log (table_name, occurred_at DESC);
CREATE INDEX IF NOT EXISTS admin_activity_log_actor_idx
  ON public.admin_activity_log (actor_id, occurred_at DESC);

GRANT SELECT ON public.admin_activity_log TO authenticated;
GRANT ALL ON public.admin_activity_log TO service_role;
ALTER TABLE public.admin_activity_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admins read activity log" ON public.admin_activity_log;
CREATE POLICY "admins read activity log" ON public.admin_activity_log
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.log_admin_activity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  old_row jsonb := CASE WHEN TG_OP IN ('UPDATE', 'DELETE') THEN to_jsonb(OLD) END;
  new_row jsonb := CASE WHEN TG_OP IN ('INSERT', 'UPDATE') THEN to_jsonb(NEW) END;
  source_row jsonb := coalesce(new_row, old_row);
  diff jsonb := '{}'::jsonb;
  field text;
  sub_field text;
  old_value jsonb;
  new_value jsonb;
  actor uuid := auth.uid();
  actor_email_value text;
  actor_name_value text;
BEGIN
  -- Public enquiry submissions and service-role lead updates are not staff edits.
  IF TG_TABLE_NAME = 'enquiries' AND (TG_OP = 'INSERT' OR actor IS NULL) THEN
    RETURN NULL;
  END IF;

  FOR field IN
    SELECT key FROM jsonb_object_keys(source_row) AS key
  LOOP
    CONTINUE WHEN field IN ('created_at', 'updated_at');
    old_value := CASE WHEN old_row IS NULL THEN NULL ELSE old_row -> field END;
    new_value := CASE WHEN new_row IS NULL THEN NULL ELSE new_row -> field END;
    CONTINUE WHEN old_value IS NOT DISTINCT FROM new_value;

    -- Expand one level of JSON objects (site_content.content, settings values)
    -- so the log names the exact field that changed.
    IF TG_OP = 'UPDATE'
      AND jsonb_typeof(old_value) = 'object'
      AND jsonb_typeof(new_value) = 'object' THEN
      FOR sub_field IN
        SELECT key FROM jsonb_object_keys(old_value || new_value) AS key
      LOOP
        IF (old_value -> sub_field) IS DISTINCT FROM (new_value -> sub_field) THEN
          diff := diff || jsonb_build_object(
            field || '.' || sub_field,
            jsonb_build_object('old', old_value -> sub_field, 'new', new_value -> sub_field)
          );
        END IF;
      END LOOP;
    ELSE
      diff := diff || jsonb_build_object(field, jsonb_build_object('old', old_value, 'new', new_value));
    END IF;
  END LOOP;

  IF TG_OP = 'UPDATE' AND diff = '{}'::jsonb THEN
    RETURN NULL;
  END IF;

  IF actor IS NOT NULL THEN
    SELECT email, full_name INTO actor_email_value, actor_name_value
    FROM public.profiles WHERE id = actor;
  END IF;

  INSERT INTO public.admin_activity_log (
    actor_id, actor_email, actor_name, action, table_name, record_id, record_label, changes
  ) VALUES (
    actor,
    actor_email_value,
    actor_name_value,
    CASE TG_OP WHEN 'INSERT' THEN 'create' WHEN 'UPDATE' THEN 'update' ELSE 'delete' END,
    TG_TABLE_NAME,
    coalesce(source_row ->> 'id', source_row ->> 'page_id', source_row ->> 'key'),
    left(coalesce(
      source_row ->> 'title',
      source_row ->> 'name',
      source_row ->> 'page_id',
      source_row ->> 'key',
      source_row ->> 'message',
      source_row ->> 'email'
    ), 200),
    diff
  );
  RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.log_admin_activity() FROM PUBLIC;

DO $$
DECLARE
  audited_table text;
BEGIN
  FOREACH audited_table IN ARRAY ARRAY[
    'products',
    'blog_posts',
    'news_items',
    'exhibitions',
    'career_vacancies',
    'site_content',
    'site_settings',
    'announcement_bar',
    'enquiries'
  ]
  LOOP
    IF to_regclass('public.' || audited_table) IS NOT NULL THEN
      EXECUTE format('DROP TRIGGER IF EXISTS %I ON public.%I', audited_table || '_activity_log', audited_table);
      EXECUTE format(
        'CREATE TRIGGER %I AFTER INSERT OR UPDATE OR DELETE ON public.%I
           FOR EACH ROW EXECUTE FUNCTION public.log_admin_activity()',
        audited_table || '_activity_log',
        audited_table
      );
    END IF;
  END LOOP;
END $$;
