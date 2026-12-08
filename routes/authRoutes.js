const express = require("express");
const User = require("../models/user");
const Provider = require("../models/provider.js");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const path = require("path");
const authMiddleware = require("../middleware/authMiddleware.js");
const roleMiddleware = require("../middleware/rolemiddleware.js");

const router = express.Router();

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, "uploads/profile-images");
    },

    filename: (req, file, cb) => {
        
        const uniqueName = Date.now() + "-" + file.originalname;

        cb(null, uniqueName);
    },
});
const upload = multer({ storage: storage });

router.post("/signup", async (req, res) => {

     console.log("🔥 SIGNUP REQUEST RECEIVED");
  console.log(req.body);

  try {
      const { name, email, password, role} = req.body;

      if(!name || !email || !password || !role) {
       return res.status(400).send("Please fill in all the details"); 
     };
     
       if(role !== "customer" && role !== "provider") {
        return res.status(400).send("Invalid role");
       }
       
       const existingUser = await User.findOne({ email });
             
       if(existingUser) {
        return res.status(400).send("Email already exists");
       };

       const hashedPassword = await bcrypt.hash(password, 10);
       
       const user = new User({
        name,
        email,
        password: hashedPassword,
        role,
       });
       
       await user.save();

       if(role === "provider") {
        const provider = new Provider({
            user: user._id,
            bio: "",
            hourlyRate: 0,
        });
        await provider.save();
       }

       return res.status(201).json({
        message: "User registered successfully",
        user
       });

  } catch (error) {
    console.error(error);
    return res.status(500).send("Server error");
  }
    
});

router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if(!email || !password) {
            return res.status(400).send("Please fill in all the details");
        };

        const user = await User.findOne({ email }).select("+password");

        if(user == null) {
            return res.status(401).send("Invalid email or password");
        };

        const isMatch = await bcrypt.compare(password, user.password);

        if(!isMatch) {
            return res.status(401).send("Invalid email or password");
        };

       const token = jwt.sign(
        {
            id: user.id,
            role: user.role,
        },
        process.env.JWT_SECRET,
        {
            expiresIn: "7d",
        }
       );

       return res.status(200).json({
        message: "Login Successful",
        token,
        user: {
            id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
        },
       });

    } catch (error) {
        console.error(error)
        return res.status(500).send("Internal server error occourred");
    }
});

router.get("/profile", authMiddleware, async (req, res) => {
   try {
    
    const user = await User.findById(req.user.id);

    if(!user) {
        return res.status(404).json({
            message: "User not found",
        });
    };

    return res.status(200).json({
        message: "Profile retrieved successfully.",
        user: {
            id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            profileImage: user.profileImage,
        }
    })
   } catch (error) {
    console.error(error);
    return res.status(500).json({
        message: "Internal server error"
    });
   };
});

router.patch(
    "/profile/image",
    authMiddleware,
    upload.single("profileImage"),
    async (req, res) => {
        try {

            if (!req.file) {
                return res.status(400).json({
                    message: "Please select a profile image.",
                });
            }

            const user = await User.findByIdAndUpdate(
                req.user.id,
                {
                    profileImage: `/uploads/profile-images/${req.file.filename}`,
                },
                { new: true }
            );

            if (!user) {
                return res.status(404).json({
                    message: "User not found.",
                });
            }

            return res.status(200).json({
                message: "Profile image uploaded successfully.",
                profileImage: user.profileImage,
            });

        } catch (error) {
            console.error(error);

            return res.status(500).json({
                message: "Failed to upload profile image.",
            });
        }
    }
);

router.patch("/profile/text", authMiddleware, async (req, res) => {
    try {
        const { name, email } = req.body;

        if (!name || !email) {
            return res.status(400).json({ message: "Name and email are required fields." });
        }

        const user = await User.findByIdAndUpdate(
            req.user.id,
            { name, email },
            { new: true }
        );

        if (!user) {
            return res.status(404).json({ message: "User not found." });
        }

        return res.status(200).json({
            message: "Profile credentials updated successfully.",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                profileImage: user.profileImage,
            }
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Internal server error occurred." });
    }
});

router.post("/auth/logout", authMiddleware, async (req, res) => {
    try {
        
        return res.status(200).json({ message: "Logged out successfully from server side logic." });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Internal server logout error." });
    }
});

router.delete("/profile/delete", authMiddleware, async (req, res) => {
    try {
        if (req.user.role === "provider") {
            await Provider.findOneAndDelete({ user: req.user.id });
        }

        const deletedUser = await User.findByIdAndDelete(req.user.id);

        if (!deletedUser) {
            return res.status(404).json({ message: "Target account records do not exist." });
        }

        return res.status(200).json({ message: "Your profile has been deleted permanently." });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to erase account profiles safely." });
    }
});


router.get(
    "/provider-test",
    authMiddleware,
    roleMiddleware("provider", "admin"),
    (req, res) => {
        res.json({
            message: "Welcome Provider!",
            user: req.user,
        });
    }
);

module.exports = router;