import { Router } from "express";
import { googleRedirect } from "../controllers/auth.controller";

export const authRouter = Router();

authRouter.get("/google/redirect", googleRedirect);
