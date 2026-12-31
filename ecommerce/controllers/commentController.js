const commentModel = require("../models/commentModel");
const handleDatabaseError = require("../utils/handleDatabaseError");
const isValidId = require("../utils/isValidId");

const getCommentsByReviewId = async (req, res) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({ success: false, message: "Please sign in." });
    }

    if (!isValidId(req.params.reviewId)) {
      return res.status(400).json({ success: false, message: "Invalid review ID." });
    }

    const reviewId = Number(req.params.reviewId);
    const comments = await commentModel.getCommentsByReviewId(reviewId);
    res.status(200).json({ success: true, comments });
  } catch (err) {
    return handleDatabaseError(err, res);
  }
};

const deleteComment = async (req, res) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({ success: false, message: "Please sign in." });
    }

    if (!isValidId(req.params.commentId)) {
      return res.status(400).json({ success: false, message: "Invalid comment ID." });
    }

    const memberId = req.user.id;
    const commentId = Number(req.params.commentId);
    const deletedCommentId = await commentModel.deleteComment(memberId, commentId);
    res.status(200).json({
      success: true,
      message: "Comment deleted.",
      commentId: deletedCommentId,
    });
  } catch (err) {
    return handleDatabaseError(err, res);
  }
};

const createComment = async (req, res) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({ success: false, message: "Please sign in." });
    }

    if (!isValidId(req.params.reviewId)) {
      return res.status(400).json({ success: false, message: "Invalid review ID." });
    }

    const { commentText, parentCommentId = null } = req.body || {};
    if (typeof commentText !== "string") {
      return res.status(400).json({ success: false, message: "Comment text is required." });
    }

    if (parentCommentId !== null && !isValidId(parentCommentId)) {
      return res.status(400).json({ success: false, message: "Invalid parent comment ID." });
    }

    const memberId = req.user.id;
    const reviewId = Number(req.params.reviewId);
    const comment = await commentModel.createComment(
      memberId,
      reviewId,
      commentText,
      parentCommentId === null ? null : Number(parentCommentId)
    );
    res.status(201).json({ success: true, message: "Comment created.", comment });
  } catch (err) {
    return handleDatabaseError(err, res);
  }
};

module.exports = { getCommentsByReviewId, deleteComment, createComment };
