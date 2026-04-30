import { v2 as cloudinary } from "cloudinary";
import dotenv from "dotenv";

// Ensure env vars are loaded regardless of import order
dotenv.config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Debug log — remove after confirming it works
console.log('[Cloudinary] Config loaded:', {
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY ? '✅ present' : '❌ missing',
  api_secret: process.env.CLOUDINARY_API_SECRET ? '✅ present' : '❌ missing',
});

export default cloudinary;