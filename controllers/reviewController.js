const mongoose = require("mongoose");
const Review = require("../models/reviews");
const Booking = require("../models/bookings");
const Provider = require("../models/provider");

const createReview = async (req, res) => {
    try {
        const { booking, rating, comment } = req.body;

        const userId = req.user.id;

        if(!booking || !mongoose.Types.ObjectId.isValid(booking)) {
            return res.status(400).json({
                message: "Please enter a valid id."
            });
        }

        if(rating === undefined || rating === null) {
            return res.status(400).json({
                message: "Rating is required."
            });
        }

        if( rating < 1 || rating > 5) {
            return res.status(400).json({
                message: "Rating must be between 1 and 5"
            });
        }

        const selectedBooking = await Booking.findById(booking);
        if(!selectedBooking) {
            return res.status(404).json({
                message: "The booking was not found."
            });
        }

        if(selectedBooking.user.toString() !== userId.toString()) {
            return res.status(403).json({
                message: "You can only review your own bookings."
            });
        }

        if(selectedBooking.status !== "completed") {
            return res.status(400).json({
                message: "You can only review completed booking."
            });
        }

        const existingReview = await Review.findOne({
            booking: selectedBooking._id,
        });
        if(existingReview) {
            return res.status(400).json({
                message: "This booking has already been reviewed."
            });
        }

        const review = await Review.create({
            user: selectedBooking.user,
            provider: selectedBooking.provider,
            booking: selectedBooking._id,
            rating,
            comment
        });

        return res.status(201).json({
            message: "Review created successfully.",
            review
        });
    } catch (error) {
        return res.status(500).json({
            message: "An internal error occurred, please try again later.",
            error: error.message
        });
    }
};

const getProviderReviews = async (req, res) => {
    try {
        const providerId = req.params.providerId;
        if(!mongoose.Types.ObjectId.isValid(providerId)) {
            return res.status(400).json({
                message: "Please provide a valid provider"
            });
        }

        const existingProvider = await Provider.findById({
            providerId
        });
        if(!existingProvider) {
            return res.status(404).json({
                message: "The provider selected was not found."
            });
        }
        const reviews = await Review.find({
            provider: providerId
        }).populate("user", "name").sort({ createdAt: -1 });

        return res.status(200).json({
            message: "Provider reviews retrieved successfully.",
            reviews
        });

    } catch (error) {
        return res.status(500).json({
            message: "An internal error occurred, please try again later."
        });
    }
};

const getReviewById = async (req, res) => {
    try {
        const reviewId = req.params.id;

        if(!mongoose.Types.ObjectId.isValid(reviewId)) {
            return res.status(400).json({
                message: "Please enter a valid review."
            });
        }

        const review = await Review.findById(reviewId)
        .populate("user", "name")
        .populate("provider")
        .populate("booking");
        if(!review) {
            return res.status(404).json({
                message: "The review selected was not found."
            });
        }

        return res.status(200).json({
            message: "Review retrieved successfully",
            review
        });

    } catch (error) {
        return res.status(500).json({
            message: "An internal error occurred please try again later.",
            error: error.message
        });
    }
};

const updateReview = async (req, res) => {
    try {
        const reviewId = req.params.id;
        const { rating, comment } = req.body;

        const userId = req.user.id;

        if(!mongoose.Types.ObjectId.isValid(reviewId)) {
            return res.status(400).json({
                message: "Please select a valid review."
            });
        }

        const review = await Review.findById(reviewId);

        if(!review) {
            return res.status(404).json({
                message: "The review was not found."
            });
        }

        if(reviews.user.toString() !== userId.toString()) {
            return res.status(403).json({
                message: "You can only update your own review."
            });
        }

        if(rating !== undefined) {
            if(rating < 1 || rating > 5) {
                return res(400).json({
                    message: "Rating must be between 1 and 5."
                });
            }
            review.rating = rating;
        }

        if(comment !== undefined) {
            review.comment = comment;
        }

        await review.save();

        return res.status(200).json({
            message: "Review updated successfully.",
            review
        });

    } catch (error) {
        return res.status(500).json({
            message: "An internal error occurred, please try again later.",
            error: error.message
        });
    }
};

const deleteReview = async (req, res) => {
    try {
        const reviewId = req.params.id;
        const userId = req.user.id;

        if(!mongoose.Types.ObjectId.isValid(reviewId)) {
            return res.status(400).json({
                message: "Please enter a valid review."
            });
        }

        const review = await Review.findById(reviewId);
        if(!review) {
            return res.status(404).json({
                message: "The review selected was not found."
            });
        }

        if(review.user.toString() !== userId.toString()) {
            return res.status(403).json({
                message: "You are not allowed to delete this review."
            });
        }

        await Review.findByIdAndDelete(reviewId);

        return res.status(200).json({
            message: "Review deleted successfully."
        });

    } catch (error) {
        return res.status(500).json({
            message: "An internal error occurred, please try again later.",
            error: error.message
        });
    }
};

module.exports = {
    createReview,
    getProviderReviews,
    getReviewById,
    updateReview,
    deleteReview,
};