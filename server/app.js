import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import studentRoutes from "./routes/student.routes.js";
import requestLogger from "./middleware/requestLogger.js";
import { errorHandler, notFoundHandler } from "./middleware/error.middleware.js";

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(requestLogger);

app.use(
  "/api/v1",
  rateLimit({
    windowMs: 60 * 1000,
    limit: 100,
    standardHeaders: "draft-8",
    legacyHeaders: false,
  }),
);

app.get("/", (req, res) => {
  res.json({ message: "Student API Running" });
});

app.use("/api/v1/students", studentRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
