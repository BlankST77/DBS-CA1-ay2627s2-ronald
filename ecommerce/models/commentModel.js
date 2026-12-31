const { query } = require("../config/database");

const getCommentsByReviewId = async (reviewId) => {
  const result = await query("SELECT * FROM public.get_comments($1)", [reviewId]);
  return result.rows;
};

const deleteComment = async (memberId, commentId) => {
  const result = await query(
    "SELECT public.delete_comment($1, $2) AS id",
    [memberId, commentId]
  );
  return result.rows[0].id;
};

const createComment = async (memberId, reviewId, commentText, parentCommentId = null) => {
  const result = await query(
    "SELECT * FROM public.create_comment($1, $2, $3, $4)",
    [memberId, reviewId, commentText, parentCommentId]
  );
  return result.rows[0];
};

module.exports = {
  getCommentsByReviewId,
  deleteComment,
  createComment,
};
