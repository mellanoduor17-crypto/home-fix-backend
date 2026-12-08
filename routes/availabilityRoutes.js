const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const { createAvailability, getAvailability, updateAvailability, deleteAvailability } = require("../controllers/availabilityController");
const authMiddleware = require("../middleware/authmiddleware");
const roleMiddleware = require("../middleware/rolemiddleware");

router.post("/", authMiddleware, roleMiddleware("provider"), createAvailability);
router.get("/:id", getAvailability);
router.patch("/:id", authMiddleware, roleMiddleware("provider"), updateAvailability);
router.delete("/:id", authMiddleware, roleMiddleware("provider"), deleteAvailability);

module.exports = router;