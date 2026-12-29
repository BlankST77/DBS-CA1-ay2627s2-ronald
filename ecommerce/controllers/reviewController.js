const reviewModel = require("../models/reviewModel");

const createReview = async (req, res) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({ success: false, message: "Please sign in." });
    }

    const memberId = req.user.id;
    const { productId, rating, reviewText } = req.body || {};

    if (!productId || rating == null || typeof reviewText !== "string") {
      return res.status(400).json({
        success: false,
        message: "Product ID, rating and review text are required.",
      });
    }

    const review = await reviewModel.createReview(
      memberId,
      productId,
      rating,
      reviewText
    );
    res.status(201).json({ success: true, message: "Review created.", review });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

const getMyReviews = async (req, res) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({ success: false, message: "Please sign in." });
    }

    const memberId = req.user.id;
    const reviews = await reviewModel.getReviewsByMemberId(memberId);
    res.status(200).json({ success: true, reviews });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

const isValidReviewId = (reviewId) => {
  // Review IDs use PostgreSQL's positive SERIAL range.
  return /^[1-9]\d*$/.test(reviewId) && Number(reviewId) <= 2147483647;
};

const updateReview = async (req, res) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({ success: false, message: "Please sign in." });
    }

    const memberId = req.user.id;
    const reviewId = Number(req.params.reviewId);
    const { rating, reviewText } = req.body || {};

    if (!isValidReviewId(req.params.reviewId)) {
      return res.status(400).json({ success: false, message: "Invalid review ID." });
    }

    if (rating == null || typeof reviewText !== "string") {
      return res.status(400).json({
        success: false,
        message: "Rating and review text are required.",
      });
    }

    const review = await reviewModel.updateReview(
      memberId,
      reviewId,
      rating,
      reviewText
    );
    res.status(200).json({ success: true, message: "Review updated.", review });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

const deleteReview = async (req, res) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({ success: false, message: "Please sign in." });
    }

    if (!isValidReviewId(req.params.reviewId)) {
      return res.status(400).json({ success: false, message: "Invalid review ID." });
    }

    const memberId = req.user.id;
    const reviewId = Number(req.params.reviewId);
    const deletedReviewId = await reviewModel.deleteReview(memberId, reviewId);
    res.status(200).json({
      success: true,
      message: "Review deleted.",
      reviewId: deletedReviewId,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

module.exports = { createReview, getMyReviews, updateReview, deleteReview };
