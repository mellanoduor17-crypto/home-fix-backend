const dns = require('node:dns');
dns.setServers(['1.1.1.1', '8.8.8.8']);
const express = require("express");
const mongoose = require("mongoose");
const path = require("path");

require("dotenv").config();
const authRoutes = require("./routes/authRoutes");
const providerRoutes = require("./routes/providerRoutes");
const categoryRoutes = require("./routes/categoryRoutes");
const serviceRoutes = require("./routes/serviceRoutes");
const availabilityRoutes = require("./routes/availabilityRoutes");
const bookingRoutes = require("./routes/bookingRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const reviewRoutes = require("./routes/reviewRoutes");


const app = express();
app.use(
    "/uploads",
    express.static(path.join(__dirname, "uploads"))
);

app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/provider", providerRoutes);
app.use("/api/category", categoryRoutes);
app.use("/api/service", serviceRoutes);
app.use("/api/availability", availabilityRoutes);
app.use("/api/booking", bookingRoutes);
app.use("/api/notification", notificationRoutes);
app.use("/api/review", reviewRoutes);


const PORT = process.env.PORT || 5000;

app.get("/", (req, res) => {
    res.send("HomeFix Backend is Running!");
});

mongoose.connect(process.env.MONGO_URL)
     .then( () => {
        console.log("MongoDB Connected");

        app.listen(PORT, "0.0.0.0", () => {
            console.log(`Server running on port ${PORT}`);
        })
     })
     .catch((error) => {
        console.error("MongoDB Connection Error:", error);
        
     });

