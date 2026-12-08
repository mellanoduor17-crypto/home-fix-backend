const mongoose = require("mongoose");
const Booking = require("../models/bookings");
const Availability = require("../models/availability");
const Provider = require("../models/provider");
const Service = require("../models/service");
const User = require("../models/user");

const createBooking = async (req, res) => {
    try {
        const { provider, service, date, startTime, endTime } = req.body;

        if (!provider || !service || !date || !startTime || !endTime) {
            return res.status(400).json({
                message: "Please send all the details required.",
            });
        }

        const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

        if (!timeRegex.test(startTime) || !timeRegex.test(endTime)) {
            return res.status(400).json({
                message: "Please provide a valid start and end time in 24-hour format."
            });
        }

        const timeToMinutes = (time) => {
            const [hours, minutes] = time.split(":").map(Number);
            return (hours * 60) + minutes;
        };

        const bookingStart = timeToMinutes(startTime);
        const bookingEnd = timeToMinutes(endTime);

        if (bookingStart >= bookingEnd) {
            return res.status(400).json({
                message: "The booking end time must be after the start time."
            });
        }

        if (
            !mongoose.Types.ObjectId.isValid(provider) ||
            !mongoose.Types.ObjectId.isValid(service)
        ) {
            return res.status(400).json({
                message: "Please select a valid provider and service."
            });
        }

        const existingProvider = await Provider.findById(provider);
        const existingService = await Service.findById(service);

        if (!existingProvider) {
            return res.status(404).json({
                message: "The provider was not found."
            });
        }

        if (!existingService) {
            return res.status(404).json({
                message: "The service was not found."
            });
        }

        if (existingService.provider.toString() !== provider) {
            return res.status(400).json({
                message: "The service is not offered by the selected provider."
            });
        }

        const durationInMinutes = bookingEnd - bookingStart;
        const durationInHours = durationInMinutes / 60;

        const price = existingProvider.hourlyRate * durationInHours;

        const bookingDate = new Date(date);

        if (isNaN(bookingDate.getTime())) {
            return res.status(400).json({
                message: "Please provide a valid date."
            });
        }

        const startOfDay = new Date(bookingDate);
        startOfDay.setHours(0, 0, 0, 0);

        const endOfDay = new Date(bookingDate);
        endOfDay.setHours(23, 59, 59, 999);

        const availabilities = await Availability.find({
            provider,
            date: {
                $gte: startOfDay,
                $lte: endOfDay
            }
        });

        if (availabilities.length === 0) {
            return res.status(400).json({
                message: "The provider is not available on the selected date."
            });
        }

        let matchingAvailability = null;

        for (const availability of availabilities) {
            const availabilityStart = timeToMinutes(availability.startTime);
            const availabilityEnd = timeToMinutes(availability.endTime);

            if (
                bookingStart >= availabilityStart &&
                bookingEnd <= availabilityEnd
            ) {
                matchingAvailability = availability;
                break;
            }
        }

        if (!matchingAvailability) {
            return res.status(400).json({
                message:
                    "The selected time is outside the provider's availability. Please select another time."
            });
        }

        const existingBookings = await Booking.find({
            provider,
            date: {
                $gte: startOfDay,
                $lte: endOfDay
            },
            status: {
                $nin: ["cancelled"]
            }
        });

        for (const existingBooking of existingBookings) {
            const existingStart = timeToMinutes(existingBooking.startTime);
            const existingEnd = timeToMinutes(existingBooking.endTime);

            const hasConflict =
                bookingStart < existingEnd &&
                bookingEnd > existingStart;

            if (hasConflict) {
                return res.status(409).json({
                    message: "The selected time is already booked."
                });
            }
        }

        const booking = await Booking.create({
            user: req.user.id,
            provider,
            service,
            date,
            startTime,
            endTime,
            price
        });

        const populatedBooking = await Booking.findById(booking._id)
            .populate({
                path: "provider",
                populate: {
                    path: "user",
                    select: "name"
                }
            })
            .populate("service")
            .populate("user", "name");

        return res.status(201).json({
            message: "Booking made successfully.",
            booking: populatedBooking
        });

    } catch (error) {
        return res.status(500).json({
            message: "An internal error occurred, please try again later.",
            error: error.message
        });
    }
};


const getBookings = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({
                message: "The user was not found."
            });
        }

        let bookings;

        if (user.role === "customer") {
            bookings = await Booking.find({
                user: user._id,
            })
                .populate({
                    path: "provider",
                    populate: {
                        path: "user",
                        select: "name"
                    }
                })
                .populate("service")
                .populate("user", "name")
                .sort({ date: 1, startTime: 1 });
        }

        else if (user.role === "provider") {

            const provider = await Provider.findOne({
                user: user._id,
            });

            if (!provider) {
                return res.status(404).json({
                    message: "The provider was not found."
                });
            }

            bookings = await Booking.find({
                provider: provider._id
            })
                .populate({
                    path: "provider",
                    populate: {
                        path: "user",
                        select: "name"
                    }
                })
                .populate("service")
                .populate("user", "name")
                .sort({ date: 1, startTime: 1 });
        }

        else {
            return res.status(403).json({
                message: "You are not authorized to view bookings."
            });
        }

        return res.status(200).json({
            message: "Bookings retrieved successfully.",
            bookings
        });

    } catch (error) {
        return res.status(500).json({
            message: "An error occurred while retrieving bookings.",
            error: error.message
        });
    }
};


const getBookingById = async (req, res) => {
    try {
        const bookingId = req.params.id;

        if (!mongoose.Types.ObjectId.isValid(bookingId)) {
            return res.status(400).json({
                message: "Please enter a valid booking."
            });
        }

        const booking = await Booking.findById(bookingId)
            .populate({
                path: "provider",
                populate: {
                    path: "user",
                    select: "name"
                }
            })
            .populate("service")
            .populate("user", "name");

        if (!booking) {
            return res.status(404).json({
                message: "The booking selected was not found."
            });
        }

        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({
                message: "The user was not found."
            });
        }

        if (user.role === "customer") {

            if (booking.user._id.toString() !== user._id.toString()) {
                return res.status(403).json({
                    message: "You are not authorized to view this booking."
                });
            }

        } else if (user.role === "provider") {

            const provider = await Provider.findOne({
                user: user._id,
            });

            if (!provider) {
                return res.status(404).json({
                    message: "The provider was not found."
                });
            }

            if (booking.provider._id.toString() !== provider._id.toString()) {
                return res.status(403).json({
                    message: "You are not authorized to view this booking."
                });
            }

        } else {
            return res.status(403).json({
                message: "You are not authorized to view bookings."
            });
        }

        return res.status(200).json({
            message: "Booking retrieved successfully.",
            booking,
        });

    } catch (error) {
        return res.status(500).json({
            message: "An error occurred while retrieving the booking.",
            error: error.message
        });
    }
};

const confirmBooking = async (req, res) => {
    try {
        const bookingId = req.params.id;

        if(!mongoose.Types.ObjectId.isValid(bookingId)) {
            return res.status(400).json({
                message: "Please provide a valid booking."
            });
        }

        const booking = await Booking.findById(bookingId);

        if(!booking) {
            return res.status(404).json({
                message: "The booking was not found."
            });
        }

        const provider = await Provider.findOne({
            user: req.user.id,
        });

        if(!provider) {
            return res.status(404).json({
                message: "The provider was not found."
            });
        }

        if(booking.provider.toString() !== provider._id.toString()) {
            return res.status(403).json({
                message: "You are not authorized to confirm this booking."
            });
        }

        if(booking.status !== "pending") {
            return res.status(400).json({
                message: "Only pending bookings can be confirmed."
            });
        }

        booking.status = "confirmed";

        await booking.save();

        return res.status(200).json({
            message: "Booking confirmed successfully.",
            booking,
        });

    } catch (error) {
        return res.status(500).json({
            message: "An internal error occurred pleas try again later.",
            error: error.message
        });
    }
};

const startBooking = async (req, res) => {
    try {
        const bookingId = req.params.id;
        if(!mongoose.Types.ObjectId.isValid(bookingId)) {
            return res.status(400).json({
                message: "Please provide a valid booking."
            });
        }

        const booking = await Booking.findById(bookingId);
        if(!booking) {
            return res.status(404).json({
                message: "The booking was not found."
            });
        }

        const provider = await Provider.findOne({
            user: req.user.id,
        });

        if(!provider) {
            return res.status(404).json({
                message: "The provider was not found."
            });
        }

        if(booking.provider.toString() !== provider._id.toString()) {
            return res.status(403).json({
                message: "You are not authorized to start this booking."
            });
        }
        if(booking.status !== "confirmed") {
            return res.status(400).json({
                messsage: "Only confirmed bookings can be started."
            });
        }
        booking.status = "inProgress";

        await booking.save();
        return res.status(200).json({
            message: "Booking started successfully.",
            booking
        });
    } catch (error) {
        return res.status(500).json({
            message: "An internal error occurred, please try again later.",
            error: error.message
        });
    }
};

const completeBooking = async (req, res) => {
    try {
        const bookingId = req.params.id;
        if(!mongoose.Types.ObjectId.isValid(bookingId)) {
            return res.status(400).json({
                message: "Please provide a valid booking."
            });
        }

        const booking = await Booking.findById(bookingId);
        if(!booking) {
            return res.status(404).json({
                message: "The booking was not found."
            });
        }

        const provider = await Provider.findOne({
            user: req.user.id,
        });

        if(!provider) {
            return res.status(404).json({
                message: "The provider was not found."
            });
        }

        if(booking.provider.toString() !== provider._id.toString()) {
            return res.status(403).json({
                message: "You are not authorized to complete this booking."
            });
        }
        if(booking.status !== "inProgress") {
            return res.status(400).json({
                messsage: "Only bookings in progress can be completed."
            });
        }
        booking.status = "completed";

        await booking.save();
        return res.status(200).json({
            message: "Booking completed successfully.",
            booking
        });
    } catch (error) {
        return res.status(500).json({
            message: "An internal error occurred, please try again later.",
            error: error.message
        });
    }
};

const cancelBooking = async (req, res) => {
    try {
        const bookingId = req.params.id;
        if(!mongoose.Types.ObjectId.isValid(bookingId)) {
            return res.status(400).json({
                message: "Please provide a valid booking."
            });
        }

        const booking = await Booking.findById(bookingId);
        if(!booking) {
            return res.status(404).json({
                message: "The booking was not found."
            });
        }

        if(booking.status !== "pending" && booking.status !== "confirmed") {
            return res.status(400).json({
                message: "Only pending or confirmed bookings can be cancelled."
            });
        }

        const provider = await Provider.findOne({
            user: req.user.id
        });
        const isCustomer = booking.user.toString() === req.user.id.toString();
        const isProvider = provider && booking.provider.toString() === provider._id.toString();

        if(!isCustomer && !isProvider) {
            return res.status(403).json({
                message: "You are not authorized to cancel this booking."
            });
        }

        const bookingStartDateTime = new Date(booking.date);

        const [hours, minutes] = booking.startTime.split(":").map(Number);
        bookingStartDateTime.setHours(hours, minutes, 0, 0);

        const currentTime = new Date();

        const thirtyMinutesBeforeStart = new Date(bookingStartDateTime.getTime() - (30 * 60 * 1000));

        if(currentTime >= thirtyMinutesBeforeStart) {
            return res.status(400).json({
                message: "This booking can no longer be cancelled because it is within 30 minutes of the scheduled start time."
            });
        }

        booking.status = "cancelled";

        await booking.save();

        return res.status(200).json({
            message: "Booking cancelled successfully.",
            booking
        });
    } catch (error) {
        return res.status(500).json({
            message: "An internal error occurred, please try again later.",
            error: error.message
        });
    }
};

const deleteBookingById = async (req, res) => {
    try {
        const bookingId = req.params.id;
        if(!mongoose.Types.ObjectId.isValid(bookingId)) {
            return res.status(400).json({
                message: "Please enter a valid booking ID."
            });
        }

        const booking = await Booking.findById(bookingId);
        if(!booking) {
            return res.status(404).json({
                message: "The booking selected was not found."
            });
        }

        const user = await User.findById(req.user.id);
        if(!user) {
            return res.status(400).json({
                message: "The user was not found."
            });
        }

        if(user.role === "customer") {
            if(booking.user.toString() !== user._id.toString()) {
                return res.status(403).json({
                    message: "You are not authorized to delete this booking."
                });
            }
        }
        else if (user.role === "provider") {
            const provider = await Provider.findOne({ user: user._id });
            if(!provider) {
                return res.status(404).json({
                    message: "The provider profile was not found."
                });
            }
            if(booking.provider.toString() !== provider._id.toString()) {
                return res.status(403).json({
                    message: "You are not authorized to delete this booking."
                });
            }
        }
        else {
            return res.status(403).json({
                message: "You are not authorized to delete bookings."
            });
        }

        await Booking.findByIdAndDelete(bookingId);
        return res.status(200).json({
            message: "Booking deleted successfully."
        });
    } catch (error) {
        return res.status(500).json({
            message: "An internal error occurred please try again later.",
            error: error.message,
        });
    }
}
module.exports = {
    createBooking,
    confirmBooking,
    startBooking,
    completeBooking,
    cancelBooking,
    getBookings,
    getBookingById,
    deleteBookingById,
};