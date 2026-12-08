const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const { createService, getServices, getService, updateService, deleteService } = require("../controllers/serviceController");
const authMiddleware  = require("../middleware/authmiddleware");
const roleMiddleware = require("../middleware/rolemiddleware");

router.post("/", authMiddleware, roleMiddleware( "provider") ,createService);
router.get("/", getServices);
router.get("/:id", getService);
router.patch("/:id", authMiddleware, updateService);
router.delete("/:id", authMiddleware, deleteService);


module.exports = router;