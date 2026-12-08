const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
    name: {
        required: true,
        type: String,
    },

    email: {
        required: true,
        type: String,
        unique: true,
    },

    password: {
        required: true,
        type: String,
        select: false,
    },

    role: {
        required: true,
        type: String,
        enum: ["customer", "provider", "admin"],
    },

    profileImage: {
        type: String,
        default: null,
    },
});

const User = mongoose.models.User || mongoose.model("User", userSchema);

module.exports = User;