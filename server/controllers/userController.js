import dotenv from 'dotenv';
dotenv.config();

import { generateToken } from "../config/utils.js";
import cloudinary from "../config/cloudinary.js";
import User from "../models/User.js";
import bcrypt from "bcryptjs";

// ── Signup ────────────────────────────────────────────────────
export const signup = async (req, res) => {
  const { fullName, email, password, address } = req.body;
  try {
    if (!fullName || !email || !password || !address) {
      return res.json({ success: false, message: "Missing Details" });
    }
    const existing = await User.findOne({ email });
    if (existing) {
      return res.json({ success: false, message: "Account already exists" });
    }
    const salt           = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    const newUser        = await User.create({ fullName, email, password: hashedPassword, address });
    const token          = generateToken(newUser._id);
    res.json({ success: true, userData: newUser, token, message: "Account created successfully" });
  } catch (error) {
    res.json({ success: false, message: error.message });
  }
};

// ── Citizen Login ─────────────────────────────────────────────
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const userData = await User.findOne({ email });
    if (!userData) return res.json({ success: false, message: "Invalid credentials" });

    const isPasswordCorrect = await bcrypt.compare(password, userData.password);
    if (!isPasswordCorrect) return res.json({ success: false, message: "Invalid credentials" });

    const token = generateToken(userData._id);
    res.json({ success: true, userData, token, message: "Login successful" });
  } catch (error) {
    res.json({ success: false, message: error.message });
  }
};

// ── Admin Login ───────────────────────────────────────────────
// Uses a special ADMIN_SECRET from .env — no signup needed
export const adminLogin = async (req, res) => {
  try {
    const { email, password, adminSecret } = req.body;

    // Verify admin secret key
    if (!adminSecret || adminSecret !== process.env.ADMIN_SECRET) {
      return res.json({ success: false, message: "Invalid admin secret key." });
    }

    const userData = await User.findOne({ email });
    if (!userData) return res.json({ success: false, message: "Admin account not found." });

    const isPasswordCorrect = await bcrypt.compare(password, userData.password);
    if (!isPasswordCorrect) return res.json({ success: false, message: "Invalid credentials." });

    // Mark as admin if not already
    if (!userData.isAdmin) {
      userData.isAdmin = true;
      await userData.save();
    }

    const token = generateToken(userData._id);
    res.json({ success: true, userData, token, isAdmin: true, message: "Admin login successful" });
  } catch (error) {
    res.json({ success: false, message: error.message });
  }
};

// ── Check Auth ────────────────────────────────────────────────
export const checkAuth = (req, res) => {
  res.json({ success: true, user: req.user });
};

// ── Update Profile ────────────────────────────────────────────
export const updateProfile = async (req, res) => {
  try {
    const { profilePic, address, fullName } = req.body;
    const userId = req.user._id;
    let updatedUser;

    if (!profilePic) {
      updatedUser = await User.findByIdAndUpdate(userId, { address, fullName }, { new: true });
    } else {
      const upload    = await cloudinary.uploader.upload(profilePic);
      updatedUser     = await User.findByIdAndUpdate(
        userId,
        { profilePic: upload.secure_url, address, fullName },
        { new: true }
      );
    }
    res.json({ success: true, user: updatedUser });
  } catch (error) {
    res.json({ success: false, message: error.message });
  }
};