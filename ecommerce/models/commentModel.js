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

module.exports = {
  getCommentsByReviewId,
  deleteComment,
};
