const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const { createReview, getProviderReviews, getReviewById, deleteReview} = require("../controllers/reviewController");
const authMiddleware = require("../middleware/authmiddleware");
const roleMiddleware = require("../middleware/rolemiddleware");

router.post("/", authMiddleware, createReview);
router.get("/:providerId", authMiddleware, getProviderReviews);
router.get("/:id", getReviewById);
router.patch("/:id", authMiddleware, deleteReview);



module.exports = router;