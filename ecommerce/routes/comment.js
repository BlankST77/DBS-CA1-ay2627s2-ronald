const router = require("express").Router();
const { verifyToken } = require("../middleware/auth");
const commentController = require("../controllers/commentController");

router.get("/review/:reviewId", verifyToken, commentController.getCommentsByReviewId);
router.delete("/:commentId", verifyToken, commentController.deleteComment);
router.post("/review/:reviewId", verifyToken, commentController.createComment);

module.exports = router;
