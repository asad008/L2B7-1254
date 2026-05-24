import express from "express";
import cors from "cors";

import router from "./routes";

import { notFound } from "./middleware/notFound.middleware";

import { globalErrorHandler } from "./middleware/error.middleware";

const app = express();

app.use(cors());

app.use(express.json());

app.use("/api", router);

app.get("/", (_req, res) => {
  res.send("DevPulse Server Running...");
});

app.use(notFound);

app.use(globalErrorHandler);

export default app;