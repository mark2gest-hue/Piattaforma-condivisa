-- Block 3 Security Remediation (A-02):
-- Isolamento RLS per membri interni ('admin', 'dev', 'member') rispetto a 'collaborator',
-- protezione blacklist email, shared_emails/emails, student_codes, knowledge_items (system_imap_config)
-- e chat_channels. Migrazione idempotente conforme alle Supabase Postgres Best Practices.

-- 1. Helper functions con (select auth.uid()) per initPlan caching e SECURITY DEFINER
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = (select auth.uid())
      AND is_active = true
      AND role IN ('admin', 'dev')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_internal_member()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = (select auth.uid())
      AND is_active = true
      AND role IN ('admin', 'dev', 'member')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_team_member()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = (select auth.uid())
      AND is_active = true
      AND role IN ('admin', 'dev', 'member', 'collaborator')
  );
$$;

-- 2. public.tasks
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Team members can select tasks" ON public.tasks;
DROP POLICY IF EXISTS "Team members can insert tasks" ON public.tasks;
DROP POLICY IF EXISTS "Team members can update tasks" ON public.tasks;
DROP POLICY IF EXISTS "Admins can delete tasks" ON public.tasks;
DROP POLICY IF EXISTS "Internal members can select tasks" ON public.tasks;
DROP POLICY IF EXISTS "Internal members can insert tasks" ON public.tasks;
DROP POLICY IF EXISTS "Internal members can update tasks" ON public.tasks;

CREATE POLICY "Internal members can select tasks"
  ON public.tasks
  FOR SELECT
  TO authenticated
  USING (public.is_internal_member());

CREATE POLICY "Internal members can insert tasks"
  ON public.tasks
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_internal_member());

CREATE POLICY "Internal members can update tasks"
  ON public.tasks
  FOR UPDATE
  TO authenticated
  USING (public.is_internal_member())
  WITH CHECK (public.is_internal_member());

CREATE POLICY "Admins can delete tasks"
  ON public.tasks
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 3. public.projects
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Team members can select projects" ON public.projects;
DROP POLICY IF EXISTS "Team members can insert projects" ON public.projects;
DROP POLICY IF EXISTS "Team members can update projects" ON public.projects;
DROP POLICY IF EXISTS "Admins can delete projects" ON public.projects;
DROP POLICY IF EXISTS "Internal members can select projects" ON public.projects;
DROP POLICY IF EXISTS "Internal members can insert projects" ON public.projects;
DROP POLICY IF EXISTS "Internal members can update projects" ON public.projects;

CREATE POLICY "Internal members can select projects"
  ON public.projects
  FOR SELECT
  TO authenticated
  USING (public.is_internal_member());

CREATE POLICY "Internal members can insert projects"
  ON public.projects
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_internal_member());

CREATE POLICY "Internal members can update projects"
  ON public.projects
  FOR UPDATE
  TO authenticated
  USING (public.is_internal_member())
  WITH CHECK (public.is_internal_member());

CREATE POLICY "Admins can delete projects"
  ON public.projects
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 4. public.calendar_events
ALTER TABLE public.calendar_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Team members can select calendar events" ON public.calendar_events;
DROP POLICY IF EXISTS "Team members can insert calendar events" ON public.calendar_events;
DROP POLICY IF EXISTS "Team members can update calendar events" ON public.calendar_events;
DROP POLICY IF EXISTS "Admins can delete calendar events" ON public.calendar_events;
DROP POLICY IF EXISTS "Internal members can select calendar events" ON public.calendar_events;
DROP POLICY IF EXISTS "Internal members can insert calendar events" ON public.calendar_events;
DROP POLICY IF EXISTS "Internal members can update calendar events" ON public.calendar_events;

CREATE POLICY "Internal members can select calendar events"
  ON public.calendar_events
  FOR SELECT
  TO authenticated
  USING (public.is_internal_member());

CREATE POLICY "Internal members can insert calendar events"
  ON public.calendar_events
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_internal_member());

CREATE POLICY "Internal members can update calendar events"
  ON public.calendar_events
  FOR UPDATE
  TO authenticated
  USING (public.is_internal_member())
  WITH CHECK (public.is_internal_member());

CREATE POLICY "Admins can delete calendar events"
  ON public.calendar_events
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 5. public.files
ALTER TABLE public.files ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Team members can select files metadata" ON public.files;
DROP POLICY IF EXISTS "Team members can insert files metadata" ON public.files;
DROP POLICY IF EXISTS "Team members can update files metadata" ON public.files;
DROP POLICY IF EXISTS "Admins can delete files metadata" ON public.files;
DROP POLICY IF EXISTS "Internal members can select files metadata" ON public.files;
DROP POLICY IF EXISTS "Internal members can insert files metadata" ON public.files;
DROP POLICY IF EXISTS "Internal members can update files metadata" ON public.files;

CREATE POLICY "Internal members can select files metadata"
  ON public.files
  FOR SELECT
  TO authenticated
  USING (public.is_internal_member());

CREATE POLICY "Internal members can insert files metadata"
  ON public.files
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_internal_member());

CREATE POLICY "Internal members can update files metadata"
  ON public.files
  FOR UPDATE
  TO authenticated
  USING (public.is_internal_member())
  WITH CHECK (public.is_internal_member());

CREATE POLICY "Admins can delete files metadata"
  ON public.files
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 6. storage.objects (bucket_id = 'team-files')
DROP POLICY IF EXISTS "Team members can view storage files" ON storage.objects;
DROP POLICY IF EXISTS "Team members can upload storage files" ON storage.objects;
DROP POLICY IF EXISTS "Team members can update storage files" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete storage files" ON storage.objects;
DROP POLICY IF EXISTS "Internal members or chat attachments select" ON storage.objects;
DROP POLICY IF EXISTS "Internal members or chat attachments insert" ON storage.objects;
DROP POLICY IF EXISTS "Internal members can update storage files" ON storage.objects;

CREATE POLICY "Internal members or chat attachments select"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'team-files'
    AND (
      public.is_internal_member()
      OR (public.is_team_member() AND name LIKE 'chat-attachments/%')
    )
  );

CREATE POLICY "Internal members or chat attachments insert"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'team-files'
    AND (
      public.is_internal_member()
      OR (public.is_team_member() AND name LIKE 'chat-attachments/%')
    )
  );

CREATE POLICY "Internal members can update storage files"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (bucket_id = 'team-files' AND public.is_internal_member())
  WITH CHECK (bucket_id = 'team-files' AND public.is_internal_member());

CREATE POLICY "Admins can delete storage files"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (bucket_id = 'team-files' AND public.is_admin());

-- 7. public.deleted_email_identifiers
ALTER TABLE public.deleted_email_identifiers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Service role / API full access to deleted email identifiers" ON public.deleted_email_identifiers;
DROP POLICY IF EXISTS "Team members can access deleted email identifiers" ON public.deleted_email_identifiers;
DROP POLICY IF EXISTS "Internal members can access deleted email identifiers" ON public.deleted_email_identifiers;

CREATE POLICY "Internal members can access deleted email identifiers"
  ON public.deleted_email_identifiers
  FOR ALL
  TO authenticated
  USING (public.is_internal_member())
  WITH CHECK (public.is_internal_member());

-- 8. public.emails (opzionale, guarded)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_tables
    WHERE schemaname = 'public' AND tablename = 'emails'
  ) THEN
    ALTER TABLE public.emails ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "Team members full access to shared emails" ON public.emails;
    DROP POLICY IF EXISTS "Internal members full access to shared emails" ON public.emails;

    CREATE POLICY "Internal members full access to shared emails"
      ON public.emails
      FOR ALL
      TO authenticated
      USING (public.is_internal_member())
      WITH CHECK (public.is_internal_member());
  END IF;
END $$;

-- 9. public.shared_emails (opzionale, guarded)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_tables
    WHERE schemaname = 'public' AND tablename = 'shared_emails'
  ) THEN
    ALTER TABLE public.shared_emails ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "Team members full access to shared emails" ON public.shared_emails;
    DROP POLICY IF EXISTS "Internal members full access to shared emails" ON public.shared_emails;

    CREATE POLICY "Internal members full access to shared emails"
      ON public.shared_emails
      FOR ALL
      TO authenticated
      USING (public.is_internal_member())
      WITH CHECK (public.is_internal_member());
  END IF;
END $$;

-- 10. public.student_codes (opzionale, guarded; NON tocca verify_student_code(TEXT))
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_tables
    WHERE schemaname = 'public' AND tablename = 'student_codes'
  ) THEN
    ALTER TABLE public.student_codes ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "Allow public select for student codes" ON public.student_codes;
    DROP POLICY IF EXISTS "Allow authenticated full access student codes" ON public.student_codes;
    DROP POLICY IF EXISTS "Permetti lettura codici a utenti anonimi per verifica" ON public.student_codes;
    DROP POLICY IF EXISTS "Permetti modifica codici ad autenticati" ON public.student_codes;
    DROP POLICY IF EXISTS "Team members full access student codes" ON public.student_codes;
    DROP POLICY IF EXISTS "Internal members full access student codes" ON public.student_codes;

    CREATE POLICY "Internal members full access student codes"
      ON public.student_codes
      FOR ALL
      TO authenticated
      USING (public.is_internal_member())
      WITH CHECK (public.is_internal_member());
  END IF;
END $$;

-- 11. public.knowledge_items (opzionale, guarded; blocca accesso a system_imap_config)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_tables
    WHERE schemaname = 'public' AND tablename = 'knowledge_items'
  ) THEN
    ALTER TABLE public.knowledge_items ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "Allow all users to read knowledge items" ON public.knowledge_items;
    DROP POLICY IF EXISTS "Allow all users to insert knowledge items" ON public.knowledge_items;
    DROP POLICY IF EXISTS "Allow all users to update knowledge items" ON public.knowledge_items;
    DROP POLICY IF EXISTS "Allow all users to delete knowledge items" ON public.knowledge_items;
    DROP POLICY IF EXISTS "knowledge_items_select_authenticated" ON public.knowledge_items;
    DROP POLICY IF EXISTS "knowledge_items_insert_authenticated" ON public.knowledge_items;
    DROP POLICY IF EXISTS "knowledge_items_delete_authenticated" ON public.knowledge_items;
    DROP POLICY IF EXISTS "Internal members can select knowledge items" ON public.knowledge_items;
    DROP POLICY IF EXISTS "Internal members can insert knowledge items" ON public.knowledge_items;
    DROP POLICY IF EXISTS "Internal members can update knowledge items" ON public.knowledge_items;
    DROP POLICY IF EXISTS "Admins can delete knowledge items" ON public.knowledge_items;

    CREATE POLICY "Internal members can select knowledge items"
      ON public.knowledge_items
      FOR SELECT
      TO authenticated
      USING (public.is_internal_member() AND category IS DISTINCT FROM 'system_imap_config');

    CREATE POLICY "Internal members can insert knowledge items"
      ON public.knowledge_items
      FOR INSERT
      TO authenticated
      WITH CHECK (public.is_internal_member() AND category IS DISTINCT FROM 'system_imap_config');

    CREATE POLICY "Internal members can update knowledge items"
      ON public.knowledge_items
      FOR UPDATE
      TO authenticated
      USING (public.is_internal_member() AND category IS DISTINCT FROM 'system_imap_config')
      WITH CHECK (public.is_internal_member() AND category IS DISTINCT FROM 'system_imap_config');

    CREATE POLICY "Admins can delete knowledge items"
      ON public.knowledge_items
      FOR DELETE
      TO authenticated
      USING (public.is_admin());
  END IF;
END $$;

-- 12. public.chat_channels (opzionale, guarded)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_tables
    WHERE schemaname = 'public' AND tablename = 'chat_channels'
  ) THEN
    ALTER TABLE public.chat_channels ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "Public channels visible to authenticated users" ON public.chat_channels;
    DROP POLICY IF EXISTS "Authenticated users can create channels" ON public.chat_channels;
    DROP POLICY IF EXISTS "Channels visible to internal members or assigned participants" ON public.chat_channels;
    DROP POLICY IF EXISTS "Internal members can create channels" ON public.chat_channels;

    CREATE POLICY "Channels visible to internal members or assigned participants"
      ON public.chat_channels
      FOR SELECT
      TO authenticated
      USING (
        (is_private = false AND public.is_internal_member())
        OR (select auth.uid())::text = ANY(member_ids)
        OR (select auth.uid()) = created_by
      );

    CREATE POLICY "Internal members can create channels"
      ON public.chat_channels
      FOR INSERT
      TO authenticated
      WITH CHECK (
        public.is_internal_member()
        AND (select auth.uid()) = created_by
      );
  END IF;
END $$;

-- =============================================================================
-- ROLLBACK (eseguire manualmente solo in caso di emergenza)
-- =============================================================================
-- DROP POLICY IF EXISTS "Internal members can select tasks" ON public.tasks;
-- DROP POLICY IF EXISTS "Internal members can insert tasks" ON public.tasks;
-- DROP POLICY IF EXISTS "Internal members can update tasks" ON public.tasks;
-- CREATE POLICY "Team members can select tasks" ON public.tasks FOR SELECT TO authenticated USING (public.is_team_member());
-- CREATE POLICY "Team members can insert tasks" ON public.tasks FOR INSERT TO authenticated WITH CHECK (public.is_team_member());
-- CREATE POLICY "Team members can update tasks" ON public.tasks FOR UPDATE TO authenticated USING (public.is_team_member()) WITH CHECK (public.is_team_member());
--
-- DROP POLICY IF EXISTS "Internal members can select projects" ON public.projects;
-- DROP POLICY IF EXISTS "Internal members can insert projects" ON public.projects;
-- DROP POLICY IF EXISTS "Internal members can update projects" ON public.projects;
-- CREATE POLICY "Team members can select projects" ON public.projects FOR SELECT TO authenticated USING (public.is_team_member());
-- CREATE POLICY "Team members can insert projects" ON public.projects FOR INSERT TO authenticated WITH CHECK (public.is_team_member());
-- CREATE POLICY "Team members can update projects" ON public.projects FOR UPDATE TO authenticated USING (public.is_team_member()) WITH CHECK (public.is_team_member());
--
-- DROP POLICY IF EXISTS "Internal members can select calendar events" ON public.calendar_events;
-- DROP POLICY IF EXISTS "Internal members can insert calendar events" ON public.calendar_events;
-- DROP POLICY IF EXISTS "Internal members can update calendar events" ON public.calendar_events;
-- CREATE POLICY "Team members can select calendar events" ON public.calendar_events FOR SELECT TO authenticated USING (public.is_team_member());
-- CREATE POLICY "Team members can insert calendar events" ON public.calendar_events FOR INSERT TO authenticated WITH CHECK (public.is_team_member());
-- CREATE POLICY "Team members can update calendar events" ON public.calendar_events FOR UPDATE TO authenticated USING (public.is_team_member()) WITH CHECK (public.is_team_member());
--
-- DROP POLICY IF EXISTS "Internal members can select files metadata" ON public.files;
-- DROP POLICY IF EXISTS "Internal members can insert files metadata" ON public.files;
-- DROP POLICY IF EXISTS "Internal members can update files metadata" ON public.files;
-- CREATE POLICY "Team members can select files metadata" ON public.files FOR SELECT TO authenticated USING (public.is_team_member());
-- CREATE POLICY "Team members can insert files metadata" ON public.files FOR INSERT TO authenticated WITH CHECK (public.is_team_member());
-- CREATE POLICY "Team members can update files metadata" ON public.files FOR UPDATE TO authenticated USING (public.is_team_member()) WITH CHECK (public.is_team_member());
--
-- DROP POLICY IF EXISTS "Internal members or chat attachments select" ON storage.objects;
-- DROP POLICY IF EXISTS "Internal members or chat attachments insert" ON storage.objects;
-- DROP POLICY IF EXISTS "Internal members can update storage files" ON storage.objects;
-- CREATE POLICY "Team members can view storage files" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'team-files' AND public.is_team_member());
-- CREATE POLICY "Team members can upload storage files" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'team-files' AND public.is_team_member());
-- CREATE POLICY "Team members can update storage files" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'team-files' AND public.is_team_member()) WITH CHECK (bucket_id = 'team-files' AND public.is_team_member());
--
-- DROP POLICY IF EXISTS "Internal members can access deleted email identifiers" ON public.deleted_email_identifiers;
-- CREATE POLICY "Service role / API full access to deleted email identifiers" ON public.deleted_email_identifiers FOR ALL TO authenticated USING (public.is_team_member()) WITH CHECK (public.is_team_member());
--
-- DROP POLICY IF EXISTS "Internal members full access to shared emails" ON public.shared_emails;
-- CREATE POLICY "Team members full access to shared emails" ON public.shared_emails FOR ALL TO authenticated USING (public.is_team_member()) WITH CHECK (public.is_team_member());
--
-- DROP POLICY IF EXISTS "Internal members full access student codes" ON public.student_codes;
-- CREATE POLICY "Allow authenticated full access student codes" ON public.student_codes FOR ALL TO authenticated USING (true) WITH CHECK (true);
--
-- DROP POLICY IF EXISTS "Internal members can select knowledge items" ON public.knowledge_items;
-- DROP POLICY IF EXISTS "Internal members can insert knowledge items" ON public.knowledge_items;
-- DROP POLICY IF EXISTS "Internal members can update knowledge items" ON public.knowledge_items;
-- DROP POLICY IF EXISTS "Admins can delete knowledge items" ON public.knowledge_items;
-- CREATE POLICY "knowledge_items_select_authenticated" ON public.knowledge_items FOR SELECT TO authenticated USING (true);
-- CREATE POLICY "knowledge_items_insert_authenticated" ON public.knowledge_items FOR INSERT TO authenticated WITH CHECK (true);
-- CREATE POLICY "knowledge_items_delete_authenticated" ON public.knowledge_items FOR DELETE TO authenticated USING (true);
--
-- DROP POLICY IF EXISTS "Channels visible to internal members or assigned participants" ON public.chat_channels;
-- DROP POLICY IF EXISTS "Internal members can create channels" ON public.chat_channels;
-- CREATE POLICY "Public channels visible to authenticated users" ON public.chat_channels FOR SELECT TO authenticated USING (is_private = false OR (select auth.uid())::text = ANY(member_ids) OR (select auth.uid()) = created_by);
-- CREATE POLICY "Authenticated users can create channels" ON public.chat_channels FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = created_by);
--
-- DROP FUNCTION IF EXISTS public.is_internal_member();
