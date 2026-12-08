const express = require("express");
const router = express.Router();
const { createNotification, getNotifications, markNotificationAsRead, deleteNotification } = require("../controllers/notificationController");
const authMiddleware = require("../middleware/authmiddleware");
const roleMiddleware = require("../middleware/rolemiddleware");


router.post("/", authMiddleware, createNotification);
router.get("/", authMiddleware, getNotifications);
router.patch("/:id", authMiddleware, markNotificationAsRead);
router.delete("/:id", authMiddleware, deleteNotification);

module.exports = router;