const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const { createBooking, confirmBooking, startBooking, completeBooking, cancelBooking, getBookings, getBookingById, deleteBookingById } = require("../controllers/bookingController");
const authMiddleware = require("../middleware/authmiddleware");
const roleMiddleware = require("../middleware/rolemiddleware");

router.post("/",authMiddleware, createBooking);
router.patch("/:id/confirm", authMiddleware, roleMiddleware("provider"), confirmBooking);
router.patch("/:id/start", authMiddleware, roleMiddleware("provider"), startBooking);
router.patch("/:id/complete", authMiddleware, roleMiddleware("provider"), completeBooking);
router.patch("/:id/cancel", authMiddleware, roleMiddleware("provider"), cancelBooking);
router.get("/", authMiddleware, getBookings);
router.get("/:id", authMiddleware, getBookingById);
router.delete("/:id", authMiddleware, deleteBookingById);

module.exports = router;