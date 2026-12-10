-- FoodLoop Initial Schema, RLS Policies, Indexes & Atomic Claim RPC
-- Run this migration in your Supabase SQL Editor or via `supabase db push`

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Enums
CREATE TYPE user_role AS ENUM ('donor', 'receiver', 'volunteer', 'admin');
CREATE TYPE donor_type AS ENUM ('restaurant', 'caterer', 'grocery_store', 'household');
CREATE TYPE verification_status AS ENUM ('pending', 'approved', 'rejected');
CREATE TYPE food_category AS ENUM ('cooked_meals', 'raw_groceries', 'produce', 'bakery', 'packaged_food', 'other');
CREATE TYPE storage_requirement AS ENUM ('hot', 'chilled', 'frozen', 'room_temperature');
CREATE TYPE quantity_unit AS ENUM ('servings', 'meals', 'kg', 'boxes', 'items');
CREATE TYPE listing_status AS ENUM ('available', 'claimed', 'picked_up', 'delivered', 'expired', 'cancelled', 'removed');
CREATE TYPE claim_status AS ENUM ('claimed', 'picked_up', 'delivered', 'cancelled');
CREATE TYPE volunteer_task_status AS ENUM ('open', 'accepted', 'picked_up', 'delivered', 'cancelled');

-- 2. User Profiles (extends auth.users)
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  phone TEXT,
  role user_role NOT NULL DEFAULT 'donor',
  donor_type donor_type,
  pickup_address TEXT,
  city TEXT,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  volunteer_vehicle TEXT,
  volunteer_area TEXT,
  timezone TEXT NOT NULL DEFAULT 'UTC',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Organizations (for Receivers / NGOs)
CREATE TABLE public.organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  org_type TEXT NOT NULL DEFAULT 'ngo',
  contact_person TEXT NOT NULL,
  phone TEXT NOT NULL,
  address TEXT NOT NULL,
  city TEXT,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  registration_number TEXT,
  verification_doc_url TEXT,
  verification_status verification_status NOT NULL DEFAULT 'pending',
  reviewed_by UUID REFERENCES public.profiles(id),
  reviewed_at TIMESTAMPTZ,
  review_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(owner_id)
);

-- 4. Food Listings
CREATE TABLE public.food_listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  donor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  item_name TEXT NOT NULL,
  category food_category NOT NULL,
  description TEXT NOT NULL,
  photo_url TEXT,
  dietary_tags TEXT[] NOT NULL DEFAULT '{}',
  allergens TEXT[] NOT NULL DEFAULT '{}',
  allergen_info_unknown BOOLEAN NOT NULL DEFAULT FALSE,
  quantity NUMERIC(10, 2) NOT NULL CHECK (quantity > 0),
  remaining_quantity NUMERIC(10, 2) NOT NULL CHECK (remaining_quantity >= 0),
  unit quantity_unit NOT NULL,
  estimated_kg NUMERIC(10, 2) NOT NULL DEFAULT 0,
  prepared_at TIMESTAMPTZ NOT NULL,
  storage_requirement storage_requirement NOT NULL,
  best_before_at TIMESTAMPTZ,
  pickup_deadline TIMESTAMPTZ NOT NULL,
  pickup_window_start TIMESTAMPTZ,
  pickup_window_end TIMESTAMPTZ,
  pickup_address TEXT NOT NULL,
  pickup_instructions TEXT,
  pickup_contact_name TEXT NOT NULL,
  pickup_contact_phone TEXT NOT NULL,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  safety_confirmed BOOLEAN NOT NULL DEFAULT FALSE CHECK (safety_confirmed = TRUE),
  status listing_status NOT NULL DEFAULT 'available',
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT deadline_before_best_before CHECK (
    best_before_at IS NULL OR pickup_deadline <= best_before_at
  ),
  CONSTRAINT remaining_lte_quantity CHECK (remaining_quantity <= quantity)
);

-- 5. Claims / Donation Orders
CREATE TABLE public.claims (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID NOT NULL REFERENCES public.food_listings(id) ON DELETE CASCADE,
  receiver_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  quantity_claimed NUMERIC(10, 2) NOT NULL CHECK (quantity_claimed > 0),
  status claim_status NOT NULL DEFAULT 'claimed',
  volunteer_id UUID REFERENCES public.profiles(id),
  needs_volunteer_delivery BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT,
  claimed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  picked_up_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Listing Status History (Audit Trail & Timeline)
CREATE TABLE public.listing_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID NOT NULL REFERENCES public.food_listings(id) ON DELETE CASCADE,
  claim_id UUID REFERENCES public.claims(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  changed_by UUID NOT NULL REFERENCES public.profiles(id),
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Notifications
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  link TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Volunteer Delivery Tasks
CREATE TABLE public.volunteer_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  claim_id UUID NOT NULL REFERENCES public.claims(id) ON DELETE CASCADE,
  listing_id UUID NOT NULL REFERENCES public.food_listings(id) ON DELETE CASCADE,
  volunteer_id UUID REFERENCES public.profiles(id),
  pickup_address TEXT NOT NULL,
  dropoff_address TEXT NOT NULL,
  status volunteer_task_status NOT NULL DEFAULT 'open',
  accepted_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Reports & Admin Audit Events
CREATE TABLE public.reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID NOT NULL REFERENCES public.food_listings(id) ON DELETE CASCADE,
  reported_by UUID NOT NULL REFERENCES public.profiles(id),
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  resolved_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.audit_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID NOT NULL REFERENCES public.profiles(id),
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id UUID NOT NULL,
  details JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Indexes for performance
CREATE INDEX idx_listings_status_deadline ON public.food_listings(status, pickup_deadline);
CREATE INDEX idx_listings_donor ON public.food_listings(donor_id);
CREATE INDEX idx_listings_location ON public.food_listings(lat, lng) WHERE lat IS NOT NULL AND lng IS NOT NULL;
CREATE INDEX idx_claims_listing_active ON public.claims(listing_id, status);
CREATE INDEX idx_claims_receiver ON public.claims(receiver_id, status);
CREATE INDEX idx_notifications_user_unread ON public.notifications(user_id, is_read, created_at DESC);
CREATE INDEX idx_org_status ON public.organizations(verification_status);

-- 11. Atomic Claim RPC (Prevents race conditions & overbooking)
CREATE OR REPLACE FUNCTION public.claim_food_listing(
  p_listing_id UUID,
  p_receiver_id UUID,
  p_quantity NUMERIC,
  p_notes TEXT DEFAULT NULL,
  p_needs_volunteer BOOLEAN DEFAULT FALSE
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_org RECORD;
  v_listing RECORD;
  v_claim_id UUID;
  v_new_remaining NUMERIC;
BEGIN
  -- Enforce caller identity matches p_receiver_id when called via user JWT
  IF auth.uid() IS NOT NULL AND auth.uid() <> p_receiver_id THEN
    RAISE EXCEPTION 'Forbidden: receiver mismatch';
  END IF;

  -- Verify receiver is an approved organization
  SELECT * INTO v_org
  FROM public.organizations
  WHERE owner_id = p_receiver_id AND verification_status = 'approved';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Only approved receiver organizations can claim food listings';
  END IF;

  -- Lock listing row FOR UPDATE
  SELECT * INTO v_listing
  FROM public.food_listings
  WHERE id = p_listing_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Listing not found';
  END IF;

  IF v_listing.pickup_deadline <= NOW() THEN
    UPDATE public.food_listings SET status = 'expired', updated_at = NOW() WHERE id = p_listing_id;
    RAISE EXCEPTION 'Listing has expired';
  END IF;

  IF v_listing.status <> 'available' THEN
    RAISE EXCEPTION 'Listing is no longer available (status: %)', v_listing.status;
  END IF;

  IF p_quantity <= 0 OR p_quantity > v_listing.remaining_quantity THEN
    RAISE EXCEPTION 'Requested quantity exceeds remaining quantity (% available)', v_listing.remaining_quantity;
  END IF;

  v_new_remaining := v_listing.remaining_quantity - p_quantity;

  INSERT INTO public.claims (
    listing_id, receiver_id, organization_id, quantity_claimed, needs_volunteer_delivery, notes
  )
  VALUES (
    p_listing_id, p_receiver_id, v_org.id, p_quantity, COALESCE(p_needs_volunteer, FALSE), p_notes
  )
  RETURNING id INTO v_claim_id;

  UPDATE public.food_listings
  SET remaining_quantity = v_new_remaining,
      status = CASE WHEN v_new_remaining = 0 THEN 'claimed'::listing_status ELSE 'available'::listing_status END,
      updated_at = NOW()
  WHERE id = p_listing_id;

  IF COALESCE(p_needs_volunteer, FALSE) THEN
    INSERT INTO public.volunteer_tasks (
      claim_id, listing_id, pickup_address, dropoff_address, status
    )
    VALUES (
      v_claim_id, p_listing_id, v_listing.pickup_address, v_org.address, 'open'
    );
  END IF;

  INSERT INTO public.listing_status_history (listing_id, claim_id, status, changed_by, note)
  VALUES (p_listing_id, v_claim_id, 'claimed', p_receiver_id, CONCAT('Claimed ', p_quantity, ' ', v_listing.unit));

  INSERT INTO public.notifications (user_id, type, title, message, link)
  VALUES
    (v_listing.donor_id, 'claim_created', 'Your food listing was claimed',
     CONCAT(v_org.name, ' claimed ', p_quantity, ' ', v_listing.unit, ' of "', v_listing.title, '".'),
     CONCAT('/listings/', p_listing_id)),
    (p_receiver_id, 'claim_created', 'Claim confirmed',
     CONCAT('You claimed ', p_quantity, ' ', v_listing.unit, ' of "', v_listing.title, '".'),
     '/my-claims');

  RETURN jsonb_build_object(
    'claim_id', v_claim_id,
    'remaining_quantity', v_new_remaining
  );
END;
$$;

-- 12. Automatic Expiration Function (can be scheduled with pg_cron every minute)
CREATE OR REPLACE FUNCTION public.expire_overdue_listings()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_count INTEGER;
BEGIN
  UPDATE public.food_listings
  SET status = 'expired', updated_at = NOW()
  WHERE status = 'available' AND pickup_deadline <= NOW();
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

-- 13. Row Level Security
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.food_listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listing_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.volunteer_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_events ENABLE ROW LEVEL SECURITY;

-- Basic RLS Policies
CREATE POLICY "Public profiles readable" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Orgs readable" ON public.organizations FOR SELECT USING (true);
CREATE POLICY "Receivers manage own org" ON public.organizations FOR ALL USING (auth.uid() = owner_id);
CREATE POLICY "Admins update any org" ON public.organizations FOR UPDATE USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
);

CREATE POLICY "Listings readable by all" ON public.food_listings FOR SELECT USING (true);
CREATE POLICY "Donors create listings" ON public.food_listings FOR INSERT WITH CHECK (auth.uid() = donor_id);
CREATE POLICY "Donors or admins update listings" ON public.food_listings FOR UPDATE USING (
  auth.uid() = donor_id OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
);

CREATE POLICY "Claims visible to involved parties or admin" ON public.claims FOR SELECT USING (
  auth.uid() = receiver_id
  OR auth.uid() = volunteer_id
  OR EXISTS (SELECT 1 FROM public.food_listings WHERE id = listing_id AND donor_id = auth.uid())
  OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
);
CREATE POLICY "Involved parties update claims" ON public.claims FOR UPDATE USING (
  auth.uid() = receiver_id
  OR auth.uid() = volunteer_id
  OR EXISTS (SELECT 1 FROM public.food_listings WHERE id = listing_id AND donor_id = auth.uid())
  OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
);

CREATE POLICY "Status history readable by all" ON public.listing_status_history FOR SELECT USING (true);
CREATE POLICY "Authenticated users insert status history" ON public.listing_status_history FOR INSERT WITH CHECK (auth.uid() = changed_by);

CREATE POLICY "Notifications belong to user" ON public.notifications FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Volunteer tasks readable by volunteers or admins" ON public.volunteer_tasks FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('volunteer', 'admin'))
);
CREATE POLICY "Volunteers or admins update tasks" ON public.volunteer_tasks FOR UPDATE USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('volunteer', 'admin'))
);

CREATE POLICY "Authenticated users create reports" ON public.reports FOR INSERT WITH CHECK (auth.uid() = reported_by);
CREATE POLICY "Admins read and update reports" ON public.reports FOR ALL USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
);

CREATE POLICY "Admins manage audit events" ON public.audit_events FOR ALL USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
);
