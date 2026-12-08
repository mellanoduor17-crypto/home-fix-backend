const mongoose = require("mongoose");

const availabilitySchema = new mongoose.Schema({

    provider: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Provider",
        required: true
    },

    date: {
        type: Date,
        required: true
    },

    startTime: {
        type: String,
        required: true
    },

    endTime: {
        type: String,
        required: true
    }
});

const Availability = mongoose.model("Availability", availabilitySchema);
module.exports = Availability;