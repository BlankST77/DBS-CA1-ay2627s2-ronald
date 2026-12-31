const { query } = require("../config/database");

const getCommentsByReviewId = async (reviewId) => {
  const result = await query("SELECT * FROM public.get_comments($1)", [reviewId]);
  return result.rows;
};

module.exports = {
  getCommentsByReviewId,
};
