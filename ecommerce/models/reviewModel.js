const { query } = require("../config/database");

const createReview = async (memberId, productId, rating, reviewText) => {
  const result = await query(
    "SELECT * FROM public.create_review($1, $2, $3, $4)",
    [memberId, productId, rating, reviewText]
  );
  return result.rows[0];
};

const getReviewsByMemberId = async (memberId) => {
  const result = await query("SELECT * FROM public.get_reviews($1)", [memberId]);
  return result.rows;
};

const updateReview = async (memberId, reviewId, rating, reviewText) => {
  const result = await query(
    "SELECT * FROM public.update_review($1, $2, $3, $4)",
    [memberId, reviewId, rating, reviewText]
  );
  return result.rows[0];
};

module.exports = { createReview, getReviewsByMemberId, updateReview };
