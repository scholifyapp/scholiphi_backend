import { Router } from "express";
import {
  signup,
  login,
  refreshToken,
  logout,
  sendOTP,
  verifyOTP,
  forgotPassword,
  resetPassword,
  resetPasswordWithOTP,
  googleRedirect,
} from "../controllers/auth.controller";

export const authRouter = Router();

// Authentication routes
authRouter.post("/signup", signup);
authRouter.post("/login", login);
authRouter.post("/refresh", refreshToken);
authRouter.post("/logout", logout);

// OTP routes
authRouter.post("/send-otp", sendOTP);
authRouter.post("/verify-otp", verifyOTP);

// Password reset routes
authRouter.post("/forgot-password", forgotPassword);
authRouter.post("/reset-password", resetPassword);
authRouter.post("/reset-password-with-otp", resetPasswordWithOTP);

// OAuth routes
authRouter.get("/google/redirect", googleRedirect);
