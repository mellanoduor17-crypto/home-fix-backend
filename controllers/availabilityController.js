const mongoose = require("mongoose");
const Availability = require("../models/availability");
const Provider = require("../models/provider");
const createAvailability = async (req, res) => {
    try {
        const { date, startTime, endTime } = req.body;

        const provider = await Provider.findOne({ user: req.user.id });

        if(!provider) {
            return res.status(404).json({
                message: "The provider was not found."
            });
        }

        if(!date || !startTime || !endTime) {
            return res.status(400).json({
                message: "Please fill in all the details."
            });  
        }

        const parsedDate = new Date(date);

        if(isNaN(parsedDate.getTime())) {
            return res.status(400).json({
                message: "Please enter a valid date."
            });
        }

        const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

        if(!timeRegex.test(startTime) || !timeRegex.test(endTime)) {
            return res.status(400).json({
                message: "Please enter a valid time in 24Hr system."
            });

        }

        const [startHour, startMinute] = startTime.split(":");
        const startHourNumber = Number(startHour);
        const startMinuteNumber = Number(startMinute);
        const startTotalMinutes = (startHourNumber * 60) + startMinuteNumber;

        const [endHour, endMinute] = endTime.split(":");
        const endHourNumber = Number(endHour);
        const endMinuteNumber = Number(endMinute);
        const endTotalMinutes = (endHourNumber * 60) + endMinuteNumber;

        if(startTotalMinutes >= endTotalMinutes) {
            return res.status(400).json({
                message: "Start time must be earlier than the end time."
            });
        }

        const existingAvailabilities = await Availability.find({
            provider: provider._id,
            date: date
        });

        let hasOverlap = false;

        existingAvailabilities.forEach((availability) => {
            const [existingStartHour, existingStartMinute] = availability.startTime.split(":");
            const existingStartHourNumber = Number(existingStartHour);
            const existingStartMinuteNumber = Number(existingStartMinute);
            const existingStartTotalMinutes = (existingStartHourNumber * 60) + existingStartMinuteNumber;

            const [existingEndHour, existingEndMinute] = availability.endTime.split(":");
            const existingEndHourNumber = Number(existingEndHour);
            const existingEndMinuteNumber = Number(existingEndMinute);
            const existingEndTotalMinutes = (existingEndHourNumber * 60) + existingEndMinuteNumber;

            if(startTotalMinutes < existingEndTotalMinutes && endTotalMinutes > existingStartTotalMinutes) {
                hasOverlap = true;
            }
        });

        if(hasOverlap) {
            return res.status(409).json({
                message: "The selected timeslot overlaps with an existing schedule."
            });
        }

        const availability = await Availability.create({
            provider: provider._id,
            date,
            startTime,
            endTime

        });
        return res.status(201).json({
            message: "Schedule added successfully.",
            availability
        });
    } catch (error) {
        return res.status(500).json({
            message: "An internal error occurred, please try again later.",
            error: error.message
        });
    }
};

const getAvailability = async (req, res) => {
    try {
        const providerId = req.params.id;
        if(!mongoose.Types.ObjectId.isValid(providerId)) {
            return res.status(400).json({
                message: "Please enter a valid provider."
            });
        }
        const availabilities = await Availability.find({ provider: providerId });
        if(availabilities.length === 0) {
            return res.status(404).json({
                message: "The provider selected has no schedule arranged yet."
            });
        }

        const now = new Date();

        const today = new Date(now);
        today.setHours(0, 0, 0, 0);

        const validAvailabilities = availabilities.filter((availability) => {
            const availabilityDate = new Date(availability.date);
            availabilityDate.setHours(0, 0, 0, 0);

            if(availabilityDate < today) {
                return false;
            }

            if(availabilityDate > today) {
                return true;
            }
            
            const [endHour, endMinute] = availability.endTime.split(":");
            const endHourNumber = Number(endHour);
            const endMinuteNumber = Number(endMinute);
            const endTotalMinutes = (endHourNumber * 60) + endMinuteNumber;
            
            const currentHour = now.getHours();
            const currentMinute = now.getMinutes();
            const currentTotalMinutes = (currentHour * 60) + currentMinute;

            return endTotalMinutes > currentTotalMinutes;
        });

        if(validAvailabilities.length === 0) {
            return res.status(404).json({
                message: "The provider has no upcoming availability."
            });
        }

        return res.status(200).json({
            message: "Availability retrieved successfully.",
            availabilities: validAvailabilities
        });
    } catch (error) {
        return res.status(500).json({
            message: "An internal error occurred, please try again later.",
            error: error.message
        });
    }
};

const updateAvailability = async (req, res) => {
    try {
        const availabilityId = req.params.id;
        if(!mongoose.Types.ObjectId.isValid(availabilityId)) {
            return res.status(400).json({
                message: "Please choose a valid Availability to update."
            });
        }

        const provider = await Provider.findOne({ user: req.user.id});
        if(!provider) {
            return res.status(404).json({
                message: "The provider account was not found."
            });
        }

        const availability = await Availability.findOne({
            _id: availabilityId,
            provider: provider._id
        });
        if(!availability) {
            return res.status(404).json({
                message: "The availability selected was not found."
            });
        }

        const { date, startTime, endTime } = req.body;

        if(date === undefined && startTime === undefined && endTime === undefined) {
          return res.status(400).json({
              message: "Please provide at least one field to update."
            });
           
        }
        const newDate = date !== undefined ? date: availability.date;
        const newStartTime = startTime !== undefined ? startTime: availability.startTime;
        const newEndTime = endTime !== undefined ? endTime: availability.endTime;

        const parsedDate = new Date(newDate);
        if(isNaN(parsedDate.getTime())) {
            return res.status(400).json({
                message: "Please enter a valid date."
            });
        }

        const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;
        if(!timeRegex.test(newStartTime) || !timeRegex.test(newEndTime)) {
            return res.status(400).json({
                message: "Please enter a valid time."
            });
        }

        const [endHour, endMinute] = newEndTime.split(":");
        const endHourNumber = Number(endHour);
        const endMinuteNumber = Number(endMinute);
        const endTotalMinutes = (endHourNumber * 60) + endMinuteNumber;
            
        const [startHour, startMinute] = newStartTime.split(":");
        const startHourNumber = Number(startHour);
        const startMinuteNumber = Number(startMinute);
        const startTotalMinutes = (startHourNumber * 60) + startMinuteNumber;

        if(startTotalMinutes >= endTotalMinutes) {
            return res.status(400).json({
                message: "Start time must be earlier than end time."
            });
        }

        const existingAvailabilities = await Availability.find({
            provider: provider._id,
            date: newDate,
            _id: { $ne: availabilityId }
        });

        let hasOverlap = false;

        existingAvailabilities.forEach((availability) => {
            const [existingStartHour, existingStartMinute] = availability.startTime.split(":");
            const existingStartHourNumber = Number(existingStartHour);
            const existingStartMinuteNumber = Number(existingStartMinute);
            const existingStartTotalMinutes = (existingStartHourNumber * 60) + existingStartMinuteNumber;

            const [existingEndHour, existingEndMinute] = availability.endTime.split(":");
            const existingEndHourNumber = Number(existingEndHour);
            const existingEndMinuteNumber = Number(existingEndMinute);
            const existingEndTotalMinutes = (existingEndHourNumber * 60) + existingEndMinuteNumber;

            if(startTotalMinutes < existingEndTotalMinutes && endTotalMinutes > existingStartTotalMinutes) {
                hasOverlap = true;
            }
        });

        if(hasOverlap) {
            return res.status(409).json({
                message: "The selected timeslot overlaps with an existing schedule."
            });
        }

        availability.date = newDate;
        availability.startTime = newStartTime;
        availability.endTime = newEndTime;

        await availability.save();

        return res.status(200).json({
            message: "Availability updated successfully.",
            availability
        });
    } catch (error) {
        return res.status(500).json({
            message: "An internal error occurred please try again later.",
            error: error.message
        });
    }
};

const deleteAvailability = async (req, res) => {
    try {
        const availabilityId = req.params.id;
        if(!mongoose.Types.ObjectId.isValid(availabilityId)) {
            return res.status(400).json({
                message: "Please select a valid availability."
            });
        }

        const provider = await Provider.findOne({ user: req.user.id});
        if(!provider){
            return res.status(404).json({
                message: "The provider was not found."
            });
        }

        const availability = await Availability.findOneAndDelete({
            _id: availabilityId,
            provider: provider._id
        });

        if(!availability) {
            return res.status(404).json({
                message: "The availability selected was not found."
            });
        }

        return res.status(200).json({
            message: "Availability deleted successfully."
        });
    } catch (error) {
        return res.status(500).json({
            message: "An internal error occurred please try again later.",
            error: error.message
        });
    }
};

module.exports = {
    createAvailability,
    getAvailability,
    updateAvailability,
    deleteAvailability,
};