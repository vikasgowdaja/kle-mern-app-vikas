import app from "./app.js";
import dotenv from "dotenv";
import mongoose from "mongoose";
import { setServers } from "node:dns/promises";

dotenv.config();

setServers(["8.8.8.8", "1.1.1.1"]);

const PORT = process.env.PORT;
const MONGODB_URI = process.env.MONGODB_URI;

try {
  if (!MONGODB_URI) {
    throw new Error("MONGODB_URI is required");
  }

  await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  console.log("MongoDB connected");
 
  app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
  });
} catch (error) {
  console.error("MongoDB startup failed:", error.message);
  process.exitCode = 1;
}
