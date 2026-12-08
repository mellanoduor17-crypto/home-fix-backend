const express = require("express");
const router = express.Router();
const Provider = require("../models/provider");
const authMiddleware = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/rolemiddleware");
const { getProviders, getProviderById } = require("../controllers/providerController");

router.post("/profile", authMiddleware, roleMiddleware("provider"), async (req, res) => {
    console.log("1.Route reached");
    try {
        console.log("1.Route reached");
        const { bio, hourlyRate } = req.body;

        console.log("2.Body recieved");

        if(hourlyRate === undefined) {
            return res.status(400).json({
                message: "Hourly rate is required."
            });
        }

        if(typeof hourlyRate !== "number" || hourlyRate < 0) {
            return res.status(400).json({
                message: "Hourly rate must be a valid positive number."
            });
        }

        if(bio && bio.length > 550) {
            return res.status(400).json({
                message: "Bio cannot exceed 550 characters."
            });
        }

        const existingProvider = await Provider.findOne({ user: req.user.id});

        console.log("Exsiting provider checked");

        if(existingProvider) {
            return res.status(409).json({
                message: "Provider profile already exists."
            });
        }
        const provider = new Provider({
            user: req.user.id,
            bio,
            hourlyRate
        });
        await provider.save();
        return res.status(201).json({
            message: "Provider created Successfully.",
            provider: provider,
        });
    } catch (error) {

         console.error(error);
        return res.status(500).json({
            message: "Server error occurred, please try again later.",
            
        });
       
    }
});

router.get("/profile", authMiddleware, roleMiddleware("provider"), async (req, res) => {
    
    const provider = await Provider.findOne({ user: req.user.id }).populate("user");

    if(!provider) {
        return res.status(404).json({
            message: "Provider profile not found",
        });
    }
    return res.status(200).json({
        message: "Provider profile retrieved successfully.",
        provider
    });
});

router.get("/", getProviders);

router.get("/:id", getProviderById);

router.patch("/profile", authMiddleware, roleMiddleware("provider"), async (req, res) => {
    try {
        const { bio, hourlyRate } = req.body;
        console.log("Received hourlyRate:", hourlyRate);
console.log("Type:", typeof hourlyRate);

    const provider = await Provider.findOne({user: req.user.id});

    if(!provider) {
        return res.status(404).json({
            message: "Provider profile not found",
        });
    }

    if(bio !== undefined) {
        if(bio.length > 550) {
            return res.status(400).json({
                messsage: "Bio cannot exceed 550 characters."
            });
        }
        provider.bio = bio;
    }

    if(hourlyRate !== undefined) {
        if(typeof hourlyRate !== "number" || hourlyRate < 0) {
            return res.status(400).json({
                message: "Hourly rate must be a valid positive number."
            });
        }
        provider.hourlyRate = hourlyRate;
    }

    await provider.save();
    console.log("Updated provider", provider);
    return res.status(200).json({
        message: "Profile was successfully updated",
        provider
    });
    } catch (error) {
        console.error(error);

        return res.status(500).json({
            message: "Server error occurred, please try again later."
        });
    }

    
});

module.exports = router;