-- review table
-- id primary
-- member_id fk
-- product_id fk
-- rating numeric 5
-- review_text varchar 1000
-- updated_at date/time
-- 1 review per member per product (con)
-- rating 1-5 (con)

-- comment table
-- id primary
-- review_id fk
-- member_id fk
-- comment_text varchar 500
-- created_at date/time
-- deleted at date/time (to refer when comment is a parent of another comment)
-- review removal comment cascade (con)
-- author exist (con)
-- unique pair for identification (con)
-- check if a reply exist in same review (con)
-- prevent a comment from being its own parent (con)
-- prevent white space comment (con)

DROP TABLE IF EXISTS public.review CASCADE;
DROP TABLE IF EXISTS public.comment CASCADE;

CREATE TABLE public.review (
    id SERIAL PRIMARY KEY,
    member_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    rating INTEGER NOT NULL,
    review_text CHARACTER VARYING(1000) NOT NULL,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT LOCALTIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT LOCALTIMESTAMP NOT NULL,

    CONSTRAINT fk_review_member_id FOREIGN KEY (member_id) REFERENCES public.member(id),
    CONSTRAINT fk_review_product_id FOREIGN KEY (product_id) REFERENCES public.product(id),

    -- prevent a member reviewing multiple times in a single product
    CONSTRAINT uq_review_member_product UNIQUE (member_id, product_id),

    -- prevent rating not being 1 to 5
    CONSTRAINT check_review_rating CHECK (rating BETWEEN 1 AND 5)
);

CREATE TABLE public.comment (
    id SERIAL PRIMARY KEY,
    review_id INTEGER NOT NULL,
    member_id INTEGER NOT NULL,
    parent_comment_id INTEGER,
    comment_text CHARACTER VARYING(500),
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT LOCALTIMESTAMP NOT NULL,
    deleted_at TIMESTAMP WITHOUT TIME ZONE,

    -- Removing review will delete the entire thread
    CONSTRAINT fk_comment_review_id FOREIGN KEY (review_id) REFERENCES public.review(id) ON DELETE CASCADE,

    -- Confirm author exists
    CONSTRAINT fk_comment_member_id FOREIGN KEY (member_id) REFERENCES public.member(id),

    -- Give postgre unique pair for parent foreign key to refer to 
    CONSTRAINT uq_comment_review_and_id UNIQUE (review_id, id),

    -- Require reply's parent to exist in the same review
    CONSTRAINT fk_comment_parent_id FOREIGN KEY (review_id, parent_comment_id) REFERENCES public.comment(review_id, id),

    -- A top-level comment has no parent. A reply must point to a different comment.
    CONSTRAINT check_comment_parent CHECK (parent_comment_id IS NULL OR parent_comment_id <> id),

    -- An active comment must contain at least one non-whitespace character.
    -- A deleted comment must have a deletion timestamp and its text cleared.
    CONSTRAINT chk_comment_text CHECK (
        (deleted_at IS NULL
            AND comment_text IS NOT NULL
            AND comment_text ~ '[^[:space:]]')
        OR (deleted_at IS NOT NULL AND comment_text IS NULL)
    )
);
