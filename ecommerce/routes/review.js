const router = require("express").Router();
const { verifyToken } = require("../middleware/auth");
const reviewController = require("../controllers/reviewController");

router.post("/", verifyToken, reviewController.createReview);
router.get("/", verifyToken, reviewController.createReview);
router.update("/", verifyToken, reviewController.createReview);
router.delete("/", verifyToken, reviewController.createReview);


module.exports = router;