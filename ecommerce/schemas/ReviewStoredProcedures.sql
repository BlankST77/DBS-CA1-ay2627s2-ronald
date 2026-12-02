-- CRUD (review)

-- Create a new review, create_review
CREATE OR REPLACE FUNCTION public.create_review(
    p_member_id INTEGER,
    p_product_id INTEGER,
    p_rating NUMERIC,
    p_review_text TEXT
)
RETURNS public.review
LANGUAGE plpgsql
AS $$
DECLARE
    v_review public.review;
    v_text TEXT := regexp_replace(
        p_review_text, '^[[:space:]]+|[[:space:]]+$', '', 'g'
    );
BEGIN
    IF p_rating IS NULL
        OR p_rating NOT BETWEEN 1 AND 5
        OR p_rating <> trunc(p_rating) THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE = 'Rating must be a whole number from 1 to 5.';
    END IF;

    IF v_text IS NULL OR char_length(v_text) NOT BETWEEN 1 AND 1000 THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE = 'Review text must have 1 to 1000 characters.';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM public.product AS p WHERE p.id = p_product_id
    ) THEN
        RAISE EXCEPTION USING
            ERRCODE = 'P0002',
            MESSAGE = 'Product not found.';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.sale_order AS so
        JOIN public.sale_order_item AS soi ON soi.sale_order_id = so.id
        WHERE so.member_id = p_member_id
          AND soi.product_id = p_product_id
          AND so.status = 'COMPLETED'
    ) THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE = 'A completed purchase is required to review this product.';
    END IF;

    INSERT INTO public.review (member_id, product_id, rating, review_text)
    VALUES (p_member_id, p_product_id, p_rating::INTEGER, v_text)
    ON CONFLICT (member_id, product_id) DO NOTHING
    RETURNING * INTO v_review;

    IF NOT FOUND THEN
        RAISE EXCEPTION USING
            ERRCODE = '23505',
            MESSAGE = 'You have already reviewed this product.';
    END IF;

    RETURN v_review;
END;
$$;

-- Update exisitng review, update_review

CREATE OR REPLACE FUNCTION public.update_review(
    p_member_id INTEGER,
    p_review_id INTEGER,
    p_rating NUMERIC,
    p_review_text TEXT
)
RETURNS public.review
LANGUAGE plpgsql
AS $$
DECLARE
    v_review public.review;
    v_text TEXT := regexp_replace(
        p_review_text, '^[[:space:]]+|[[:space:]]+$', '', 'g'
    );
BEGIN
    IF p_rating IS NULL
        OR p_rating NOT BETWEEN 1 AND 5
        OR p_rating <> trunc(p_rating) THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE = 'Rating must be a whole number from 1 to 5.';
    END IF;

    IF v_text IS NULL OR char_length(v_text) NOT BETWEEN 1 AND 1000 THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE = 'Review text must have 1 to 1000 characters.';
    END IF;

    UPDATE public.review AS r
    SET rating = p_rating::INTEGER,
        review_text = v_text,
        updated_at = LOCALTIMESTAMP
    WHERE r.id = p_review_id AND r.member_id = p_member_id
    RETURNING r.* INTO v_review;

    IF NOT FOUND THEN
        RAISE EXCEPTION USING
            ERRCODE = 'P0002',
            MESSAGE = 'Review not found or you do not own it.';
    END IF;

    RETURN v_review;
END;
$$;


-- Delete existing review

CREATE OR REPLACE FUNCTION public.delete_review(
    p_member_id INTEGER,
    p_review_id INTEGER
)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_deleted_id INTEGER;
BEGIN
    DELETE FROM public.review AS r
    WHERE r.id = p_review_id AND r.member_id = p_member_id
    RETURNING r.id INTO v_deleted_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION USING
            ERRCODE = 'P0002',
            MESSAGE = 'Review not found or you do not own it.';
    END IF;

    RETURN v_deleted_id;
END;
$$;

-- Retrieve all reviews, get_reviews

CREATE OR REPLACE FUNCTION public.get_reviews(p_member_id INTEGER)
RETURNS TABLE (
    id INTEGER,
    product_id INTEGER,
    product_name CHARACTER VARYING,
    rating INTEGER,
    review_text CHARACTER VARYING,
    updated_at TIMESTAMP WITHOUT TIME ZONE
)
LANGUAGE sql
STABLE
AS $$
    SELECT r.id, r.product_id, p.name, r.rating, r.review_text, r.updated_at
    FROM public.review AS r
    JOIN public.product AS p ON p.id = r.product_id
    WHERE r.member_id = p_member_id
    ORDER BY r.updated_at DESC, r.id DESC;
$$;




