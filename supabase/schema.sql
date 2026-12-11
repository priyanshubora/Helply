
-- ==========================================
-- HELPLY DATABASE SCHEMA V1
-- ==========================================

-- 1. USER PROFILES

CREATE TABLE public.profiles (
    id UUID PRIMARY KEY
        REFERENCES auth.users(id) ON DELETE CASCADE,

    full_name TEXT NOT NULL DEFAULT '',

    role TEXT NOT NULL DEFAULT 'user'
        CHECK (role IN ('user', 'worker', 'admin')),

    locality TEXT,

    latitude DOUBLE PRECISION
        CHECK (latitude BETWEEN -90 AND 90),

    longitude DOUBLE PRECISION
        CHECK (longitude BETWEEN -180 AND 180),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- 2. SERVICE CATEGORIES

CREATE TABLE public.service_categories (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    base_price NUMERIC(10, 2) NOT NULL
        CHECK (base_price >= 0),
    created_at TIMESTAMPTZ DEFAULT NOW()
);


-- 3. WORKER PROFILES

CREATE TABLE public.worker_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    profile_id UUID UNIQUE
        REFERENCES public.profiles(id)
        ON DELETE SET NULL,

    external_id TEXT UNIQUE,

    full_name TEXT NOT NULL,

    service_id TEXT NOT NULL
        REFERENCES public.service_categories(id),

    locality TEXT NOT NULL,

    latitude DOUBLE PRECISION NOT NULL
        CHECK (latitude BETWEEN -90 AND 90),

    longitude DOUBLE PRECISION NOT NULL
        CHECK (longitude BETWEEN -180 AND 180),

    rating NUMERIC(2, 1) DEFAULT 0
        CHECK (rating BETWEEN 0 AND 5),

    experience_years INTEGER DEFAULT 0
        CHECK (experience_years >= 0),

    completed_jobs INTEGER DEFAULT 0
        CHECK (completed_jobs >= 0),

    completion_rate DOUBLE PRECISION DEFAULT 0
        CHECK (completion_rate BETWEEN 0 AND 1),

    cancellation_rate DOUBLE PRECISION DEFAULT 0
        CHECK (cancellation_rate BETWEEN 0 AND 1),

    response_time_minutes INTEGER DEFAULT 30
        CHECK (response_time_minutes > 0),

    hourly_rate NUMERIC(10, 2) NOT NULL
        CHECK (hourly_rate > 0),

    available BOOLEAN NOT NULL DEFAULT TRUE,

    verified BOOLEAN NOT NULL DEFAULT FALSE,

    is_demo BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMPTZ DEFAULT NOW()
);


-- 4. BOOKINGS

CREATE TABLE public.bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL
        REFERENCES public.profiles(id),

    worker_id UUID NOT NULL
        REFERENCES public.worker_profiles(id),

    service_id TEXT NOT NULL
        REFERENCES public.service_categories(id),

    booking_type TEXT NOT NULL DEFAULT 'instant'
        CHECK (
            booking_type IN ('instant', 'scheduled')
        ),

    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (
            status IN (
                'pending',
                'accepted',
                'rejected',
                'in_progress',
                'completed',
                'cancelled'
            )
        ),

    service_address TEXT NOT NULL,

    scheduled_at TIMESTAMPTZ,

    duration_hours INTEGER NOT NULL DEFAULT 1
        CHECK (duration_hours BETWEEN 1 AND 24),

    quoted_amount NUMERIC(10, 2) NOT NULL
        CHECK (quoted_amount >= 0),

    notes TEXT,

    created_at TIMESTAMPTZ DEFAULT NOW(),

    updated_at TIMESTAMPTZ DEFAULT NOW(),

    CHECK (
        booking_type = 'instant'
        OR scheduled_at IS NOT NULL
    )
);


-- 5. REVIEWS

CREATE TABLE public.reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    booking_id UUID NOT NULL UNIQUE
        REFERENCES public.bookings(id),

    rating INTEGER NOT NULL
        CHECK (rating BETWEEN 1 AND 5),

    comment TEXT,

    created_at TIMESTAMPTZ DEFAULT NOW()
);


-- 6. DATABASE INDEXES

CREATE INDEX worker_service_idx
ON public.worker_profiles(service_id);

CREATE INDEX worker_availability_idx
ON public.worker_profiles(service_id, available)
WHERE verified = TRUE;

CREATE INDEX booking_user_idx
ON public.bookings(user_id);

CREATE INDEX booking_worker_idx
ON public.bookings(worker_id);

CREATE INDEX booking_status_idx
ON public.bookings(status);


-- 7. AUTOMATIC PROFILE CREATION

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN

    INSERT INTO public.profiles (
        id,
        full_name,
        role
    )
    VALUES (
        NEW.id,
        COALESCE(
            NEW.raw_user_meta_data ->> 'full_name',
            ''
        ),
        'user'
    );

    RETURN NEW;

END;
$$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_user();


-- 8. ADMIN ROLE CHECK

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = auth.uid()
        AND role = 'admin'
    );
$$;

REVOKE ALL ON FUNCTION public.is_admin()
FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.is_admin()
TO authenticated;


-- 9. ENABLE ROW LEVEL SECURITY

ALTER TABLE public.profiles
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.service_categories
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.worker_profiles
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.bookings
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.reviews
ENABLE ROW LEVEL SECURITY;


-- 10. PROFILE POLICIES

CREATE POLICY "Read own profile or admin"
ON public.profiles
FOR SELECT
TO authenticated
USING (
    id = auth.uid()
    OR public.is_admin()
);

CREATE POLICY "Update own profile"
ON public.profiles
FOR UPDATE
TO authenticated
USING (id = auth.uid())
WITH CHECK (id = auth.uid());


-- 11. SERVICE POLICIES

CREATE POLICY "Read service categories"
ON public.service_categories
FOR SELECT
TO anon, authenticated
USING (TRUE);


-- 12. WORKER POLICIES

CREATE POLICY "Read verified workers"
ON public.worker_profiles
FOR SELECT
TO authenticated
USING (
    verified = TRUE
    OR profile_id = auth.uid()
    OR public.is_admin()
);

CREATE POLICY "Worker updates own profile"
ON public.worker_profiles
FOR UPDATE
TO authenticated
USING (profile_id = auth.uid())
WITH CHECK (profile_id = auth.uid());


-- 13. BOOKING POLICIES

CREATE POLICY "Read related bookings"
ON public.bookings
FOR SELECT
TO authenticated
USING (
    user_id = auth.uid()
    OR EXISTS (
        SELECT 1
        FROM public.worker_profiles w
        WHERE w.id = bookings.worker_id
        AND w.profile_id = auth.uid()
    )
    OR public.is_admin()
);


-- 14. REVIEW POLICIES

CREATE POLICY "Read related reviews"
ON public.reviews
FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.bookings b
        WHERE b.id = reviews.booking_id
    )
);


-- 15. RESTRICT CLIENT PERMISSIONS

REVOKE ALL ON TABLE
    public.profiles,
    public.service_categories,
    public.worker_profiles,
    public.bookings,
    public.reviews
FROM anon, authenticated;

GRANT SELECT ON public.service_categories
TO anon, authenticated;

GRANT SELECT ON
    public.profiles,
    public.worker_profiles,
    public.bookings,
    public.reviews
TO authenticated;

-- Users cannot modify their own role.

GRANT UPDATE (
    full_name,
    locality,
    latitude,
    longitude
)
ON public.profiles
TO authenticated;

-- Workers cannot modify ratings,
-- verification status or ML history.

GRANT UPDATE (
    available,
    hourly_rate
)
ON public.worker_profiles
TO authenticated;


-- 16. AUTOMATIC BOOKING TIMESTAMP

CREATE OR REPLACE FUNCTION public.update_timestamp()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

CREATE TRIGGER booking_updated_at
BEFORE UPDATE ON public.bookings
FOR EACH ROW
EXECUTE FUNCTION public.update_timestamp();


-- 17. INSERT SERVICE CATEGORIES

INSERT INTO public.service_categories
    (id, name, description, base_price)
VALUES
(
    'S001',
    'Cleaning',
    'Professional home cleaning services',
    250
),
(
    'S002',
    'Cooking',
    'Home cooking and meal preparation',
    300
),
(
    'S003',
    'Plumbing',
    'Plumbing repairs and installations',
    350
),
(
    'S004',
    'Electrical Work',
    'Electrical repairs and maintenance',
    400
),
(
    'S005',
    'Babysitting',
    'Childcare and babysitting services',
    300
);

-- END OF SCHEMA
