const mongoose = require("mongoose");

const providerSchema = new mongoose.Schema({

    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    bio: {
        type: String,
        trim: true,
        maxlength: 550
    },

    hourlyRate: {
        type: Number,
        required: true,
        min: 0
    },

});

const Provider = mongoose.model("Provider", providerSchema);
module.exports = Provider;