const Category = require("../models/Category");
const mongoose = require("mongoose");

const createCategory = async (req, res) => {
   try {
     const { name, description } = req.body;

      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({
         message: "Category name must be a non-empty string."
        });
       }

    const category = await Category.create({
        name,
        description,
    });

    return res.status(201).json({
        message: "Category created successfully.",
        category,
    });
   } catch (error) {
    return res.status(500).json({
        message: "Failed to create category",
        error: error.message,
    });
   }
};

const getCategories = async (req, res) => {
    try {
        const categories = await Category.find();

        return res.status(200).json({
            categories,
        });
    } catch (error) {
        return res.status(500).json({
            message: "Failed to retrieve categories",
            error: error.message,
        });
    }
};

const getCategory = async (req, res) => {
    try {
        const {id} = req.params;

        if(!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Please enter a valid category.",
            })
        }

        const category = await Category.findById(
            id
        );

        if(!category) {
            return res.status(404).json({
                message: "The category was not found."
            });
        }

        return res.status(200).json({
            category,
        });
    } catch (error) {
        return res.status(500).json({
            message: "An error occurred, please try again later.",
            error: error.message
        });
    }
};

const updateCategory = async (req, res) => {
    try {
        const {id} = req.params;

        if(!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
            message: "Please enter a valid category",
          });
        }
        const category = await Category.findById(id);

        if(!category) {
            return res.status(404).json({
                message: "The category was not found.",
            });
        }

        const { name, description } = req.body;

        if(name) {
            category.name = name;
        }

        if(description) {
            category.description = description;
        }

        await category.save();

        return res.status(200).json({
            message: "Category updated successfully.",
            category,
        });
    
    } catch (error) {
        return res.status(500).json({
            message: "An internal error occured. Please try again later.",
            error: error.message,
        });
    }
};

const deleteCategory = async (req, res) => {
    try {
        const { id } = req.params;

    if(!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({
            message: "Please enter a valid category name."
        });
    }

    const category = await Category.findByIdAndDelete( id );

    if(!category){
        return res.status(404).json({
            message: "Category selected was not found."
        });
    }

    return res.status(200).json({
        message: "Category deleted successfully."
    });

    } catch (error) {
        return res.status(500).json({
            message: "An internal error occurred, please try again later."
        });
    }
};

module.exports = {
    createCategory,
    getCategories,
    getCategory,
    updateCategory,
    deleteCategory,
};