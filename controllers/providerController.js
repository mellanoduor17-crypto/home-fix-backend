const Provider = require("../models/provider");
const mongoose = require("mongoose");

const getProviders = async (req, res) => {
   try {
     const providers = await Provider.find()
        .populate("user", "name");

    return res.status(200).json(providers);

   } catch (error) {
    console.error(error);
    return res.status(500).json({
        message: "Server error occurred."
    })
   }
};

const getProviderById = async (req, res) => {
    try {
        const providerId = req.params.id;

    if(!mongoose.Types.ObjectId.isValid(providerId)) {
        return res.status(400).json({
            message: "Invalid provider ID."
        });
    }
    const provider = await Provider.findById(providerId)
       .populate("user", "name");

    if(!provider) {
        return res.status(404).json({
            message: "Provider not found"
        });

    }

    return res.status(200).json({
        message: "Provider retrieved successfully",
        provider
    });
    } catch (error) {
        console.error(error);

        return res.status(500).json({
            message:" Server error occurred."
        });
    }
};

module.exports = {
    getProviders,
    getProviderById
};