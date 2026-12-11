-- Wat Prem Pracha | Supabase / PostgreSQL | Initial migration
-- Run once in SQL Editor in a new, empty project. No example personal data.
-- Do not run the old MySQL/PHP schema in Supabase.
BEGIN;
CREATE SCHEMA IF NOT EXISTS extensions;
CREATE EXTENSION IF NOT EXISTS btree_gist WITH SCHEMA extensions;
SET LOCAL search_path = public, extensions, pg_catalog;
CREATE SCHEMA temple_private;
REVOKE ALL ON SCHEMA temple_private FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA temple_private TO authenticated;

CREATE TABLE temple_private.user_roles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('admin','staff'))
);
ALTER TABLE temple_private.user_roles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON temple_private.user_roles FROM PUBLIC, anon, authenticated;
CREATE FUNCTION temple_private.is_staff() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM temple_private.user_roles r
  WHERE r.user_id = (SELECT auth.uid()) AND r.role IN ('admin','staff'));
$$;
REVOKE ALL ON FUNCTION temple_private.is_staff() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION temple_private.is_staff() TO authenticated;

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '' CHECK (char_length(full_name)<=150),
  phone text NOT NULL DEFAULT '' CHECK (char_length(phone)<=30),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.halls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE CHECK (char_length(name) BETWEEN 1 AND 150),
  capacity integer NOT NULL DEFAULT 0 CHECK (capacity>=0),
  description text NOT NULL DEFAULT '',
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL,
  hall_id uuid NOT NULL REFERENCES public.halls(id),
  deceased_name text NOT NULL CHECK (char_length(deceased_name) BETWEEN 1 AND 150),
  contact_name text NOT NULL CHECK (char_length(contact_name) BETWEEN 1 AND 150),
  phone text NOT NULL CHECK (char_length(phone) BETWEEN 1 AND 30),
  start_date date NOT NULL,
  end_date date NOT NULL,
  note text NOT NULL DEFAULT '' CHECK (char_length(note)<=2000),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','cancelled')),
  decision_note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (end_date >= start_date),
  CONSTRAINT booking_no_overlap EXCLUDE USING gist
    (hall_id WITH =, daterange(start_date,end_date,'[]') WITH &&)
    WHERE (status = 'approved'),
  CONSTRAINT booking_identity UNIQUE (id,hall_id,start_date,end_date,status)
);
CREATE INDEX bookings_user_idx ON public.bookings(user_id);
CREATE INDEX bookings_status_idx ON public.bookings(status);

-- Public-safe funeral information only. Personal contacts remain in bookings.
-- A funeral must be linked to an approved reservation with matching hall/dates.
CREATE TABLE public.funerals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL UNIQUE,
  hall_id uuid NOT NULL REFERENCES public.halls(id),
  start_date date NOT NULL,
  end_date date NOT NULL,
  booking_status text GENERATED ALWAYS AS ('approved'::text) STORED,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 150),
  age integer CHECK (age BETWEEN 0 AND 150),
  photo_path text,
  status text NOT NULL DEFAULT 'planned' CHECK (status IN ('planned','active','completed','cancelled')),
  published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (end_date >= start_date),
  CONSTRAINT funeral_approved_booking FOREIGN KEY
    (booking_id,hall_id,start_date,end_date,booking_status)
    REFERENCES public.bookings(id,hall_id,start_date,end_date,status)
    DEFERRABLE INITIALLY IMMEDIATE
);
CREATE INDEX funerals_public_idx ON public.funerals(published,start_date,end_date);
CREATE TABLE public.ceremonies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  funeral_id uuid NOT NULL REFERENCES public.funerals(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 150),
  event_date date NOT NULL,
  event_time time NOT NULL,
  location text NOT NULL DEFAULT '',
  UNIQUE(funeral_id,event_date,event_time,title)
);
CREATE INDEX ceremonies_date_idx ON public.ceremonies(event_date,event_time);
CREATE TABLE public.services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  category text NOT NULL,
  price numeric(12,2) NOT NULL CHECK (price>=0),
  description text NOT NULL DEFAULT '',
  active boolean NOT NULL DEFAULT true
);
CREATE TABLE public.charges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  funeral_id uuid NOT NULL REFERENCES public.funerals(id),
  service_id uuid REFERENCES public.services(id),
  label text NOT NULL,
  quantity integer NOT NULL CHECK(quantity>0),
  unit_price numeric(12,2) NOT NULL CHECK(unit_price>=0),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX charges_funeral_idx ON public.charges(funeral_id);
CREATE TABLE public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  funeral_id uuid NOT NULL REFERENCES public.funerals(id),
  amount numeric(12,2) NOT NULL CHECK(amount>0),
  method text NOT NULL,
  paid_date date NOT NULL,
  reference text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX payments_funeral_idx ON public.payments(funeral_id);
CREATE TABLE public.announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  body text NOT NULL,
  published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.displays (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  mode text NOT NULL CHECK (mode IN ('all','hall','cremation')),
  hall_id uuid REFERENCES public.halls(id),
  active boolean NOT NULL DEFAULT true,
  rotation_seconds integer NOT NULL DEFAULT 12 CHECK (rotation_seconds BETWEEN 5 AND 120),
  CHECK ((mode='hall' AND hall_id IS NOT NULL) OR (mode<>'hall' AND hall_id IS NULL))
);
CREATE TABLE public.settings (
  id integer PRIMARY KEY CHECK(id=1),
  temple_name text NOT NULL,
  contact_text text NOT NULL DEFAULT '',
  signage_message text NOT NULL DEFAULT '',
  signage_seconds integer NOT NULL DEFAULT 12 CHECK(signage_seconds BETWEEN 5 AND 120)
);
INSERT INTO public.settings(id,temple_name,signage_message)
VALUES(1,'วัดเปรมประชา','ขอแสดงความอาลัยอย่างสุดซึ้ง');
CREATE TABLE temple_private.audit_logs (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_id uuid,
  table_name text NOT NULL,
  action text NOT NULL,
  entity_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE temple_private.audit_logs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON temple_private.audit_logs FROM PUBLIC, anon, authenticated;
CREATE FUNCTION temple_private.log_change() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
  INSERT INTO temple_private.audit_logs(actor_id,table_name,action,entity_id)
  VALUES(auth.uid(),TG_TABLE_NAME,TG_OP,
    CASE WHEN TG_OP='DELETE' THEN (to_jsonb(OLD)->>'id') ELSE (to_jsonb(NEW)->>'id') END);
  RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION temple_private.log_change() FROM PUBLIC, anon, authenticated;

-- Apply explicit RLS and grants even when Dashboard defaults change.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['profiles','halls','bookings','funerals','ceremonies','services','charges','payments','announcements','displays','settings'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
    EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC, anon, authenticated',t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated',t);
    EXECUTE format('CREATE POLICY staff_manage ON public.%I FOR ALL TO authenticated USING ((SELECT temple_private.is_staff())) WITH CHECK ((SELECT temple_private.is_staff()))',t);
    EXECUTE format('CREATE TRIGGER audit_change AFTER INSERT OR UPDATE OR DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION temple_private.log_change()',t);
  END LOOP;
END;
$$;

CREATE POLICY profile_read_own ON public.profiles FOR SELECT TO authenticated USING(id=(SELECT auth.uid()));
CREATE POLICY profile_create_own ON public.profiles FOR INSERT TO authenticated WITH CHECK(id=(SELECT auth.uid()));
CREATE POLICY profile_update_own ON public.profiles FOR UPDATE TO authenticated USING(id=(SELECT auth.uid())) WITH CHECK(id=(SELECT auth.uid()));
CREATE POLICY booking_read_own ON public.bookings FOR SELECT TO authenticated USING(user_id=(SELECT auth.uid()));
CREATE POLICY booking_request_own ON public.bookings FOR INSERT TO authenticated WITH CHECK (
  user_id=(SELECT auth.uid()) AND status='pending' AND decision_note=''
  AND start_date >= (now() AT TIME ZONE 'Asia/Bangkok')::date
  AND EXISTS (SELECT 1 FROM public.halls h WHERE h.id=hall_id AND h.active)
);
-- Only staff can update booking rows. Approved booking conflicts fail atomically.
-- No public access to profiles, bookings, charges or payments.
GRANT SELECT ON public.halls,public.services,public.announcements,public.displays,public.settings,public.ceremonies TO anon;
-- Do not expose internal reservation identifier through anonymous funeral reads.
GRANT SELECT(id,hall_id,start_date,end_date,name,age,photo_path,status,published,created_at) ON public.funerals TO anon;
CREATE POLICY halls_public ON public.halls FOR SELECT TO anon, authenticated USING(active);
CREATE POLICY services_public ON public.services FOR SELECT TO anon, authenticated USING(active);
CREATE POLICY announcement_public ON public.announcements FOR SELECT TO anon, authenticated USING(published);
CREATE POLICY display_public ON public.displays FOR SELECT TO anon, authenticated USING(active);
CREATE POLICY settings_public ON public.settings FOR SELECT TO anon, authenticated USING(true);
CREATE POLICY funeral_public ON public.funerals FOR SELECT TO anon, authenticated USING(published AND status IN ('planned','active','completed'));
CREATE POLICY ceremonies_public ON public.ceremonies FOR SELECT TO anon, authenticated USING (
  EXISTS (SELECT 1 FROM public.funerals f WHERE f.id=funeral_id AND f.published AND f.status IN ('planned','active','completed'))
);
-- Owners can read their own financial records through their approved booking.
CREATE POLICY charges_owner ON public.charges FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.funerals f JOIN public.bookings b ON b.id=f.booking_id
    WHERE f.id=funeral_id AND b.user_id=(SELECT auth.uid()))
);
CREATE POLICY payments_owner ON public.payments FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.funerals f JOIN public.bookings b ON b.id=f.booking_id
    WHERE f.id=funeral_id AND b.user_id=(SELECT auth.uid()))
);
CREATE POLICY funeral_owner ON public.funerals FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.bookings b WHERE b.id=booking_id AND b.user_id=(SELECT auth.uid()))
);
CREATE POLICY ceremony_owner ON public.ceremonies FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.funerals f JOIN public.bookings b ON b.id=f.booking_id
    WHERE f.id=funeral_id AND b.user_id=(SELECT auth.uid()))
);

-- Safe availability: publish reserved date ranges, not booking contacts or IDs.
CREATE FUNCTION public.hall_availability(p_start date,p_end date)
RETURNS TABLE(hall_id uuid, reserved_from date, reserved_to date)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT b.hall_id,b.start_date,b.end_date FROM public.bookings b
    JOIN public.halls h ON h.id=b.hall_id
    WHERE h.active AND b.status='approved' AND p_start<=p_end
      AND p_end-p_start<=366 AND b.start_date<=p_end AND b.end_date>=p_start;
$$;
REVOKE ALL ON FUNCTION public.hall_availability(date,date) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.hall_availability(date,date) TO anon,authenticated;

COMMIT;
-- Next: create an administrator in Authentication > Users and grant its exact
-- UUID a staff/admin role in temple_private.user_roles using the SQL Editor.
-- Configure Storage separately; no bucket is made public by this migration.
-- Before public launch, run role and booking tests against the actual project.
