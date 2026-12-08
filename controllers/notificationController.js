const mongoose = require("mongoose");

const Notification = require("../models/notifications");
const User = require("../models/user");

const createNotification = async (req, res) => {
    try {
        const {user, title, message } = req.body;

        if(!user || !title || !message) {
            return res.status(400).json({
                message: "User, title and message are required."
            });
        }
        if(!mongoose.Types.ObjectId.isValid(user)) {
            return res.status(400).json({
                message: "Please enter a valid user ID."
            });
        }

        const existingUser = await User.findById(user);
        if(!user) {
            return res.status(404).json({
                message: "The selected user was not found."
            });
        }

        const notification = await Notification.create({
            user,
            title,
            message
        });

        return res.status(201).json({
            message: "Notification created successfully.",
            notification,
        });
    } catch (error) {
        return res.status(500).json({
            message: "An internal error occurred, please try again later.",
            error: error.message
        });
    }
};

const getNotifications = async (req, res) => {
    try {
        const userId = req.user.id;

        if(!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({
                message: "Please enter a valid user id."
            });
        }

        const notifications = await Notification.find({
            user: userId,
        }).sort({ createdAt: -1 });

        return res.status(200).json({
            message: "Notifications retrieved successfully.",
            notifications,
        });
    } catch (error) {
        return res.status(500).json({
            message: "An internal error occurred, please try again later.",
            error: error.message
        });
    }
};

const markNotificationAsRead = async (req, res) => {
    try {
        const notificationId = req.params.id;

        if(!mongoose.Types.ObjectId.isValid(notificationId)) {
            return res.status(400).json({
                message: "Please eneter a valid notification id."
            });
        }

        const notification = await Notification.findById(notificationId);
        if(!notification) {
            return res.status(404).json({
                message: "Notification selected was not found.",
            });
        }

        if(notification.user.toString() !== req.user.id) {
            return res.status(403).json({
                message: "You are not allowed to modify this notification."
            });
        }

        notification.isRead = true;

        await notification.save();

        return res.status(200).json({
            message: "Notification marked as read.",
            notification
        });
    } catch (error) {
        return res.status(500).json({
            message: "An internal error occurred, please try again later.",
            error: error.message
        });
    }
};

const deleteNotification = async (req, res) => {
    try {
        const notificationId = req.params.id;

        if(!mongoose.Types.ObjectId.isValid(notificationId)) {
            return res.status(400).json({
                message: "Please enter a valid notification.",
            });
        }

        const notification = await Notification.findById(notificationId);

        if(!notification) {
            return res.status(404).json({
                message: "The notification selected was not found.",
            });
        }

        if(notification.user.toString() !== req.user.id) {
            return res.status(403).json({
                message: "You are not allowed to delete this notification."
            });
        }

        await Notification.findByIdAndDelete(notificationId);

        return res.status(200).json({
            message: "Notification deleted successfully.",
        });
    } catch (error) {
        return res.status(500).json({
            message: "An internal error occurred, please try again later.",
            error: error.message
        });
    }
};

module.exports = {
    createNotification,
    getNotifications,
    markNotificationAsRead,
    deleteNotification,
}