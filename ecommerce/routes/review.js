const router = require("express").Router();
const { verifyToken } = require("../middleware/auth");
const reviewController = require("../controllers/reviewController");

router.post("/", verifyToken, reviewController.createReview);
router.get("/mine", verifyToken, reviewController.getMyReviews);
router.put("/:reviewId", verifyToken, reviewController.updateReview);
router.delete("/:reviewId", verifyToken, reviewController.deleteReview);

module.exports = router;
