const mongoose = require("mongoose");

const categorySchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        unique: true,
        trim: true,
    },

    description: {
        type: String,
        maxlength: 90,
        trim: true,
    },
});

const Category = mongoose.models.Category ||  mongoose.model("Category", categorySchema);

module.exports = Category;