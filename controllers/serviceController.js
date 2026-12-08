const mongoose = require("mongoose");
const Service = require("../models/service");
const Category = require("../models/category");
const Provider = require("../models/provider");

const createService = async (req, res) => {
    try {
        const {name, category, description } = req.body;

        if(!name || !category || !description) {
            return res.status(400).json({
                message: "Please fill in all the details",
            });
        }

        if(!mongoose.Types.ObjectId.isValid(category)) {
            return res.status(400).json({
                message: "Please enter a valid category."
            });
        }

        const existingCategory = await Category.findById(category);

        if(!existingCategory) {
            return res.status(404).json({
                message:"The category was not found."
            });
        }

        const provider = await Provider.findOne({ user: req.user.id });

        if(!provider) {
            return res.status(404).json({
                message: "Provider profile not found."
            });
        }

        const service = await Service.create({
            name,
            description,
            category,
            provider: provider._id
        });

        return res.status(201).json({
            message: "Service created successfully",
            service
        });

    } catch (error) {
        return res.status(500).json({
            message: "An internal error occurred, please try again later.",
        });
    }
};

const getServices = async (req, res) => {
    try {
        const services = await Service.find()
            .populate({
                path: "category", 
                select: "name"
         })
            .populate({
                path: "provider",
                select: "user hourlyRate",
                populate: {
                    path: "user",
                    select: "name"
                }
            });

        return res.status(200).json({
            services
        });
    } catch (error) {
        return res.status(500).json({
            message: "An internal error occurred, please try again later."
        });
    }
};

const getService = async (req, res) => {
    try {
        const serviceId = req.params.id;

        if(!mongoose.Types.ObjectId.isValid(serviceId)) {
            return res.status(400).json({
                message: "Please enter a valid service."
            });
        }

        const service = await Service.findById(serviceId)
               .populate({
                   path: "provider",
                   select: "user bio hourlyRate",
                   populate: {
                       path: "user",
                       select: "name"
                   }
               })
               .populate({
                  path: "category",
                  select: "name"
               });

        if(!service){
            return res.status(404).json({
                message: "Service not found."
            });
        }

        return res.status(200).json({
            service
        });

    } catch (error) {
        return res.status(500).json({
            message: "An internal error occurred, please try again later."
        });
    }
};

const updateService = async (req, res) => {
    try {
        const serviceId = req.params.id;

        if(!mongoose.Types.ObjectId.isValid(serviceId)) {
            return res.status(400).json({
                message: "Please enter a valid service to update."
            });
        }

        const service = await Service.findById(serviceId);

        if(!service) {
            return res.status(404).json({
                message: "The service was not found"
            });
        }

        const { name, category, description } = req.body;

        if(name) {
            service.name = name
        }

        if(category) {
            service.category = category
        }

        if(description) {
            service.description = description
        }

        const provider = await Provider.findOne({ user: req.user.id });

        if(!provider) {
            return res.status(404).json({
                message: "Provider profile not found."
            });
        }

        if(!service.provider.equals(provider._id)) {
            return res.status(403).json({
                message: "You are not allowed to update this service."
            });
        }

        await service.save();

        await service.populate({
            path: "category",
            select: "name"
        });


        return res.status(201).json({
            message: "Service updated successfully.",
            service
        });

    } catch (error) {
       return res.status(500).json({
        message: "An internal error occurred, please try again later.",
        error: error.message
       });
    }
};

const deleteService = async (req, res) => {
    try {
        const serviceId = req.params.id;

        if(!mongoose.Types.ObjectId.isValid(serviceId)){
            return res.status(400).json({
                message: "Please select a valid service."
            });
        }
        const service = await Service.findById(serviceId);

        if(!service) {
            return res.status(404).json({
                message: "The service was not found."
            });
        }

        const provider = await Provider.findOne({ user: req.user.id});

        if(!provider) {
            return res.status(404).json({
                message: "Provider not found."
            });
        }
        
        if(!service.provider.equals(provider._id)) {
            return res.status(403).json({
                message: "You are not allowed to delete this service."
            });
        }

        await Service.findByIdAndDelete(serviceId);

        return res.status(200).json({
            message: "Service deleted successfully."
        });
    } catch (error) {
        return res.status(500).json({
            message: "An internal error occurred, please try again later."
        });
    }
};

module.exports = {
    createService,
    getServices,
    getService,
    updateService,
    deleteService,
}