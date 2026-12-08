const mongoose = require("mongoose");

const serviceSchema = new mongoose.Schema({

    name: {
        type: String,
        required: true,
        trim: true,
    },

    provider: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Provider",
        required: true
    },

    category: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Category",
        required: true
    },

    description: {
        type: String,
        maxlength: 300,
        trim: true
    }
});

const Service = mongoose.model("Service", serviceSchema);
module.exports = Service;