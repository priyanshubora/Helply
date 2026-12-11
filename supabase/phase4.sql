
-- HELPLY PHASE 4

-- Worker application status
ALTER TABLE public.worker_profiles
ADD COLUMN IF NOT EXISTS application_status TEXT
NOT NULL DEFAULT 'pending'
CHECK (
    application_status IN (
        'pending', 'approved', 'rejected'
    )
);

UPDATE public.worker_profiles
SET application_status = 'approved'
WHERE verified = TRUE;

-- Ensure booking service matches worker service
ALTER TABLE public.worker_profiles
ADD CONSTRAINT worker_service_unique
UNIQUE (id, service_id);

ALTER TABLE public.bookings
ADD CONSTRAINT booking_worker_service_fk
FOREIGN KEY (worker_id, service_id)
REFERENCES public.worker_profiles(id, service_id);

-- Worker application
CREATE OR REPLACE FUNCTION public.apply_as_worker(
    p_service_id TEXT,
    p_locality TEXT,
    p_latitude DOUBLE PRECISION,
    p_longitude DOUBLE PRECISION,
    p_experience INTEGER,
    p_hourly_rate NUMERIC
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_worker_id UUID;
    v_name TEXT;
BEGIN
    SELECT full_name INTO v_name
    FROM public.profiles
    WHERE id = auth.uid()
    AND role = 'user'
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Customer account required';
    END IF;

    IF p_experience IS NULL
       OR p_experience NOT BETWEEN 0 AND 60
       OR p_hourly_rate IS NULL
       OR p_hourly_rate NOT BETWEEN 50 AND 5000
       OR p_locality IS NULL
       OR length(trim(p_locality)) = 0 THEN
        RAISE EXCEPTION 'Invalid application details';
    END IF;

    INSERT INTO public.worker_profiles (
        profile_id,
        full_name,
        service_id,
        locality,
        latitude,
        longitude,
        experience_years,
        hourly_rate,
        available,
        verified,
        is_demo,
        application_status
    )
    VALUES (
        auth.uid(),
        v_name,
        p_service_id,
        p_locality,
        p_latitude,
        p_longitude,
        p_experience,
        p_hourly_rate,
        FALSE,
        FALSE,
        FALSE,
        'pending'
    )
    RETURNING id INTO v_worker_id;

    RETURN v_worker_id;
END;
$$;

-- Admin approval or rejection
CREATE OR REPLACE FUNCTION public.review_worker(
    p_worker_id UUID,
    p_approve BOOLEAN
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_profile_id UUID;
BEGIN
    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'Admin access required';
    END IF;

    IF p_approve IS NULL THEN
        RAISE EXCEPTION 'Decision required';
    END IF;

    UPDATE public.worker_profiles
    SET
        verified = p_approve,
        available = p_approve,
        application_status = CASE
            WHEN p_approve THEN 'approved'
            ELSE 'rejected'
        END
    WHERE id = p_worker_id
    AND is_demo = FALSE
    AND application_status = 'pending'
    AND profile_id IS NOT NULL
    RETURNING profile_id INTO v_profile_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Pending application not found';
    END IF;

    IF p_approve THEN
        UPDATE public.profiles
        SET role = 'worker'
        WHERE id = v_profile_id
        AND role = 'user';

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Invalid applicant role';
        END IF;
    END IF;
END;
$$;

-- Secure booking creation
CREATE OR REPLACE FUNCTION public.create_booking(
    p_worker_id UUID,
    p_booking_type TEXT,
    p_address TEXT,
    p_scheduled_at TIMESTAMPTZ,
    p_duration INTEGER,
    p_notes TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_worker public.worker_profiles%ROWTYPE;
    v_booking_id UUID;
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid()
        AND role = 'user'
    ) THEN
        RAISE EXCEPTION 'Customer account required';
    END IF;

    SELECT * INTO v_worker
    FROM public.worker_profiles
    WHERE id = p_worker_id
    AND verified = TRUE
    AND available = TRUE
    AND is_demo = FALSE
    AND profile_id IS NOT NULL
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Worker is not bookable';
    END IF;

    IF p_duration IS NULL
       OR p_duration NOT BETWEEN 1 AND 24
       OR p_address IS NULL
       OR length(trim(p_address)) < 5
       OR length(p_address) > 500 THEN
        RAISE EXCEPTION 'Invalid booking details';
    END IF;

    IF p_booking_type IS NULL
       OR p_booking_type NOT IN (
           'instant', 'scheduled'
       ) THEN
        RAISE EXCEPTION 'Invalid booking type';
    END IF;

    IF p_booking_type = 'scheduled'
       AND (
           p_scheduled_at IS NULL
           OR p_scheduled_at <= NOW()
       ) THEN
        RAISE EXCEPTION 'Select a future date';
    END IF;

    INSERT INTO public.bookings (
        user_id,
        worker_id,
        service_id,
        booking_type,
        service_address,
        scheduled_at,
        duration_hours,
        quoted_amount,
        notes,
        status
    )
    VALUES (
        auth.uid(),
        v_worker.id,
        v_worker.service_id,
        p_booking_type,
        trim(p_address),
        CASE
            WHEN p_booking_type = 'scheduled'
            THEN p_scheduled_at
            ELSE NULL
        END,
        p_duration,
        v_worker.hourly_rate * p_duration,
        p_notes,
        'pending'
    )
    RETURNING id INTO v_booking_id;

    RETURN v_booking_id;
END;
$$;

-- Secure booking status transitions
CREATE OR REPLACE FUNCTION public.change_booking_status(
    p_booking_id UUID,
    p_status TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_booking public.bookings%ROWTYPE;
    v_worker_owner UUID;
    v_allowed BOOLEAN := FALSE;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    SELECT * INTO v_booking
    FROM public.bookings
    WHERE id = p_booking_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Booking not found';
    END IF;

    SELECT profile_id INTO v_worker_owner
    FROM public.worker_profiles
    WHERE id = v_booking.worker_id;

    -- Customer cancellation
    IF auth.uid() = v_booking.user_id THEN
        v_allowed :=
            v_booking.status IN ('pending', 'accepted')
            AND p_status = 'cancelled';

    -- Worker actions
    ELSIF auth.uid() = v_worker_owner THEN
        v_allowed :=
            (
                v_booking.status = 'pending'
                AND p_status IN ('accepted', 'rejected')
            )
            OR (
                v_booking.status = 'accepted'
                AND p_status = 'in_progress'
            )
            OR (
                v_booking.status = 'in_progress'
                AND p_status = 'completed'
            );
    END IF;

    IF v_allowed IS DISTINCT FROM TRUE THEN
        RAISE EXCEPTION 'Invalid or unauthorized status change';
    END IF;

    UPDATE public.bookings
    SET status = p_status
    WHERE id = p_booking_id;
END;
$$;

-- Restrict function execution
REVOKE ALL ON FUNCTION public.apply_as_worker(
    TEXT, TEXT, DOUBLE PRECISION,
    DOUBLE PRECISION, INTEGER, NUMERIC
) FROM PUBLIC, anon;

REVOKE ALL ON FUNCTION public.review_worker(
    UUID, BOOLEAN
) FROM PUBLIC, anon;

REVOKE ALL ON FUNCTION public.create_booking(
    UUID, TEXT, TEXT, TIMESTAMPTZ, INTEGER, TEXT
) FROM PUBLIC, anon;

REVOKE ALL ON FUNCTION public.change_booking_status(
    UUID, TEXT
) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.apply_as_worker(
    TEXT, TEXT, DOUBLE PRECISION,
    DOUBLE PRECISION, INTEGER, NUMERIC
) TO authenticated;

GRANT EXECUTE ON FUNCTION public.review_worker(
    UUID, BOOLEAN
) TO authenticated;

GRANT EXECUTE ON FUNCTION public.create_booking(
    UUID, TEXT, TEXT, TIMESTAMPTZ, INTEGER, TEXT
) TO authenticated;

GRANT EXECUTE ON FUNCTION public.change_booking_status(
    UUID, TEXT
) TO authenticated;
