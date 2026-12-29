-- CRUD (comment)

-- Only members other than the review author can start a thread.
-- On their own review, the author may reply only to another member's comment.
CREATE OR REPLACE FUNCTION public.create_comment(
    p_member_id INTEGER,
    p_review_id INTEGER,
    p_comment_text TEXT,
    p_parent_comment_id INTEGER DEFAULT NULL
)
RETURNS public.comment
LANGUAGE plpgsql
AS $$
DECLARE
    v_comment public.comment;
    v_review_member_id INTEGER;
    v_parent_member_id INTEGER;
    v_parent_deleted_at TIMESTAMP WITHOUT TIME ZONE;
    v_text TEXT := regexp_replace(
        p_comment_text, '^[[:space:]]+|[[:space:]]+$', '', 'g'
    );
BEGIN
    IF v_text IS NULL OR char_length(v_text) NOT BETWEEN 1 AND 500 THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE = 'Comment text must have 1 to 500 characters.';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM public.member AS m WHERE m.id = p_member_id
    ) THEN
        RAISE EXCEPTION USING
            ERRCODE = 'P0002',
            MESSAGE = 'Member not found.';
    END IF;

    -- Keep the review available while validating and inserting the comment.
    SELECT r.member_id INTO v_review_member_id
    FROM public.review AS r
    WHERE r.id = p_review_id
    FOR KEY SHARE;

    IF NOT FOUND THEN
        RAISE EXCEPTION USING
            ERRCODE = 'P0002',
            MESSAGE = 'Review not found.';
    END IF;

    IF p_parent_comment_id IS NULL THEN
        IF v_review_member_id = p_member_id THEN
            RAISE EXCEPTION USING
                ERRCODE = '42501',
                MESSAGE = 'You cannot post a top-level comment on your own review.';
        END IF;
    ELSE
        -- Keep the parent active until this reply is saved.
        SELECT c.member_id, c.deleted_at INTO v_parent_member_id, v_parent_deleted_at
        FROM public.comment AS c
        WHERE c.id = p_parent_comment_id AND c.review_id = p_review_id
        FOR SHARE;

        IF NOT FOUND THEN
            RAISE EXCEPTION USING
                ERRCODE = '22023',
                MESSAGE = 'The parent comment must belong to this review.';
        END IF;

        IF v_parent_deleted_at IS NOT NULL THEN
            RAISE EXCEPTION USING
                ERRCODE = '22023',
                MESSAGE = 'You cannot reply to a deleted comment.';
        END IF;

        IF v_review_member_id = p_member_id AND v_parent_member_id = p_member_id THEN
            RAISE EXCEPTION USING
                ERRCODE = '42501',
                MESSAGE = 'On your own review, you may reply only to comments by other members.';
        END IF;
    END IF;

    INSERT INTO public.comment (review_id, member_id, parent_comment_id, comment_text)
    VALUES (p_review_id, p_member_id, p_parent_comment_id, v_text)
    RETURNING * INTO v_comment;

    RETURN v_comment;
END;
$$;

-- Retrieve multiple comments, get_comments
CREATE OR REPLACE FUNCTION public.get_comments(p_review_id INTEGER)
RETURNS TABLE (
    id INTEGER,
    review_id INTEGER,
    member_id INTEGER,
    member_username CHARACTER VARYING,
    parent_comment_id INTEGER,
    comment_text CHARACTER VARYING,
    created_at TIMESTAMP WITHOUT TIME ZONE,
    deleted_at TIMESTAMP WITHOUT TIME ZONE
)
LANGUAGE plpgsql
STABLE
AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM public.review AS r WHERE r.id = p_review_id
    ) THEN
        RAISE EXCEPTION USING
            ERRCODE = 'P0002',
            MESSAGE = 'Review not found.';
    END IF;

    -- Keep deleted parent rows available so replies can still be placed in the thread.
    RETURN QUERY
    SELECT c.id, c.review_id, c.member_id, m.username, c.parent_comment_id,
           c.comment_text, c.created_at, c.deleted_at
    FROM public.comment AS c
    JOIN public.member AS m ON m.id = c.member_id
    WHERE c.review_id = p_review_id
    ORDER BY c.created_at, c.id;
END;
$$;

-- Delete single comment, delete_comment
CREATE OR REPLACE FUNCTION public.delete_comment(
    p_member_id INTEGER,
    p_comment_id INTEGER
)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_deleted_id INTEGER;
BEGIN
    -- Clear the text and preserve the parent row for existing replies.
    UPDATE public.comment AS c
    SET comment_text = NULL,
        deleted_at = LOCALTIMESTAMP
    WHERE c.id = p_comment_id
      AND c.member_id = p_member_id
      AND c.deleted_at IS NULL
    RETURNING c.id INTO v_deleted_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION USING
            ERRCODE = 'P0002',
            MESSAGE = 'Comment not found, already deleted, or you do not own it.';
    END IF;

    RETURN v_deleted_id;
END;
$$;
