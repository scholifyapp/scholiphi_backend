import cookieParser from "cookie-parser";
import cors from "cors";
import express, { ErrorRequestHandler } from "express";
import morgan from "morgan";
import { PORT } from "./envVars";
import { appRouter } from "./routes/route";
import { bootBullMq } from "./queues";
import { consoleLog } from "./utils/consoleLog";

const app = express();

app.use(
  cors({
    origin: process.env.FRONTEND_URL,
    credentials: true,
  })
);
app.use(morgan("dev"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

bootBullMq();

app.get("/", (_req, res) => {
  res.send("Server is running ✅");
});

app.use("/v1", appRouter);

app.use((_req, res) => {
  res.status(404).json({ message: "Route not found" });
});

const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  consoleLog(error.stack, "error");
  res.status(500).json({ message: "Internal server error" });
  next(error);
};

app.use(errorHandler);

app.listen(PORT, () => {
  consoleLog(`Server is running on port ${PORT}`, "info");
});

export default app;
