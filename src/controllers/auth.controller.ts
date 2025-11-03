import { RequestHandler } from "express";
import { eq, and, gt } from "drizzle-orm";
import { db } from "../db/db";
import { users, refreshTokens } from "../db/schema";
import {
  hashPassword,
  verifyPassword,
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  generateOTP,
  generateResetToken,
  getCookieMaxAge,
} from "../utils/auth";
import {
  signupSchema,
  loginSchema,
  sendOTPSchema,
  verifyOTPSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  resetPasswordWithOTPSchema,
} from "../utils/validations";
import { queueOTPEmail, queuePasswordResetEmail } from "../services/email.service";
import {
  storeOTP,
  verifyAndDeleteOTP,
  deleteOTP,
  storePasswordResetToken,
  verifyAndDeletePasswordResetToken,
} from "../services/redis-token.service";
import { consoleLog } from "../utils/consoleLog";
import { JWT_ACCESS_EXPIRES_IN, JWT_REFRESH_EXPIRES_IN } from "../envVars";

export const signup: RequestHandler = async (req, res) => {
  try {
    const validatedData = signupSchema.parse(req.body);

    // Check if user already exists
    const existingUser = await db
      .select()
      .from(users)
      .where(eq(users.email, validatedData.email))
      .limit(1);

    if (existingUser.length > 0) {
      return res.status(400).json({ message: "User with this email already exists" });
    }

    // Hash password
    const hashedPassword = await hashPassword(validatedData.password);

    // Create user
    const [newUser] = await db
      .insert(users)
      .values({
        firstName: validatedData.firstName,
        lastName: validatedData.lastName,
        email: validatedData.email,
        password: hashedPassword,
        role: validatedData.role,
        emailVerified: false,
      })
      .returning();

    // Generate access and refresh tokens
    const accessToken = generateAccessToken({
      userId: newUser.id,
      email: newUser.email,
    });

    const refreshTokenValue = generateRefreshToken({
      userId: newUser.id,
      email: newUser.email,
    });

    // Store refresh token in database
    const refreshTokenExpiresAt = new Date(
      Date.now() + getCookieMaxAge(JWT_REFRESH_EXPIRES_IN)
    );

    await db.insert(refreshTokens).values({
      userId: newUser.id,
      token: refreshTokenValue,
      expiresAt: refreshTokenExpiresAt,
      revoked: false,
    });

    // Set tokens in HTTP-only cookies
    const isProduction = process.env.NODE_ENV === "production";
    const accessCookieMaxAge = getCookieMaxAge(JWT_ACCESS_EXPIRES_IN);
    const refreshCookieMaxAge = getCookieMaxAge(JWT_REFRESH_EXPIRES_IN);

    res.cookie("accessToken", accessToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? "none" : "lax",
      maxAge: accessCookieMaxAge,
      path: "/",
    });

    res.cookie("refreshToken", refreshTokenValue, {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? "none" : "lax",
      maxAge: refreshCookieMaxAge,
      path: "/",
    });

    // Generate and store OTP for email verification
    const otp = generateOTP(6);
    await storeOTP(newUser.email, otp, "email_verification");

    // Queue OTP email
    await queueOTPEmail({
      email: newUser.email,
      otp,
      type: "email_verification",
    });

    consoleLog(`User signed up: ${newUser.email}`, "info");

    return res.status(201).json({
      message: "User created successfully",
      user: {
        id: newUser.id,
        firstName: newUser.firstName,
        lastName: newUser.lastName,
        email: newUser.email,
        role: newUser.role,
        emailVerified: newUser.emailVerified,
      },
    });
  } catch (error: unknown) {
    if (error instanceof Error && error.name === "ZodError") {
      return res.status(400).json({
        message: "Validation error",
        errors: (error as unknown as { issues: unknown[] }).issues,
      });
    }
    consoleLog(`Signup error: ${error}`, "error");
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const login: RequestHandler = async (req, res) => {
  try {
    const validatedData = loginSchema.parse(req.body);

    // Find user
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, validatedData.email))
      .limit(1);

    if (!user || !user.password) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // Verify password
    const isPasswordValid = await verifyPassword(validatedData.password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // Generate access and refresh tokens
    const accessToken = generateAccessToken({
      userId: user.id,
      email: user.email,
    });

    const refreshTokenValue = generateRefreshToken({
      userId: user.id,
      email: user.email,
    });

    // Revoke old refresh tokens for this user
    await db
      .update(refreshTokens)
      .set({ revoked: true })
      .where(eq(refreshTokens.userId, user.id));

    // Store new refresh token in database
    const refreshTokenExpiresAt = new Date(
      Date.now() + getCookieMaxAge(JWT_REFRESH_EXPIRES_IN)
    );

    await db.insert(refreshTokens).values({
      userId: user.id,
      token: refreshTokenValue,
      expiresAt: refreshTokenExpiresAt,
      revoked: false,
    });

    // Set tokens in HTTP-only cookies
    const isProduction = process.env.NODE_ENV === "production";
    const accessCookieMaxAge = getCookieMaxAge(JWT_ACCESS_EXPIRES_IN);
    const refreshCookieMaxAge = getCookieMaxAge(JWT_REFRESH_EXPIRES_IN);

    res.cookie("accessToken", accessToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? "none" : "lax",
      maxAge: accessCookieMaxAge,
      path: "/",
    });

    res.cookie("refreshToken", refreshTokenValue, {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? "none" : "lax",
      maxAge: refreshCookieMaxAge,
      path: "/",
    });

    consoleLog(`User logged in: ${user.email}`, "info");

    return res.json({
      message: "Login successful",
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        emailVerified: user.emailVerified,
      },
    });
  } catch (error: unknown) {
    if (error instanceof Error && error.name === "ZodError") {
      return res.status(400).json({
        message: "Validation error",
        errors: (error as unknown as { issues: unknown[] }).issues,
      });
    }
    consoleLog(`Login error: ${error}`, "error");
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const sendOTP: RequestHandler = async (req, res) => {
  try {
    const validatedData = sendOTPSchema.parse(req.body);

    // Check if user exists for password reset
    if (validatedData.type === "password_reset") {
      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.email, validatedData.email))
        .limit(1);

      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
    }

    // Delete any existing OTP for this email and type (Redis will overwrite, but delete for clarity)
    await deleteOTP(validatedData.email, validatedData.type);

    // Generate and store new OTP in Redis (15 minutes expiration)
    const otp = generateOTP(6);
    await storeOTP(validatedData.email, otp, validatedData.type);

    // Queue OTP email
    await queueOTPEmail({
      email: validatedData.email,
      otp,
      type: validatedData.type,
    });

    return res.json({
      message: "OTP sent successfully",
    });
  } catch (error: unknown) {
    if (error instanceof Error && error.name === "ZodError") {
      return res.status(400).json({
        message: "Validation error",
        errors: (error as unknown as { issues: unknown[] }).issues,
      });
    }
    consoleLog(`Send OTP error: ${error}`, "error");
    return res.status(500).json({ message: "Failed to send OTP" });
  }
};

export const verifyOTP: RequestHandler = async (req, res) => {
  try {
    const validatedData = verifyOTPSchema.parse(req.body);

    // Verify OTP from Redis (automatically deletes after verification)
    const isValid = await verifyAndDeleteOTP(
      validatedData.email,
      validatedData.code,
      validatedData.type
    );

    if (!isValid) {
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }

    // If email verification, update user
    if (validatedData.type === "email_verification") {
      await db
        .update(users)
        .set({ emailVerified: true })
        .where(eq(users.email, validatedData.email));
    }

    consoleLog(`OTP verified for ${validatedData.email}`, "info");

    return res.json({
      message: "OTP verified successfully",
      verified: true,
    });
  } catch (error: unknown) {
    if (error instanceof Error && error.name === "ZodError") {
      return res.status(400).json({
        message: "Validation error",
        errors: (error as unknown as { issues: unknown[] }).issues,
      });
    }
    consoleLog(`Verify OTP error: ${error}`, "error");
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const forgotPassword: RequestHandler = async (req, res) => {
  try {
    const validatedData = forgotPasswordSchema.parse(req.body);

    // Find user
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, validatedData.email))
      .limit(1);
      
    if (!user) {
      // Don't reveal if user exists or not
      return res.json({
        message: "If an account exists with this email, a password reset link has been sent",
      });
    }

    // Generate reset token
    const resetToken = generateResetToken();

    // Store reset token in Redis (15 minutes expiration)
    await storePasswordResetToken(user.id, resetToken);

    // Queue password reset email
    await queuePasswordResetEmail({
      email: user.email,
      resetToken,
      firstName: user.firstName,
    });

    return res.json({
      message: "If an account exists with this email, a password reset link has been sent",
    });
  } catch (error: unknown) {
    if (error instanceof Error && error.name === "ZodError") {
      return res.status(400).json({
        message: "Validation error",
        errors: (error as unknown as { issues: unknown[] }).issues,
      });
    }
    consoleLog(`Forgot password error: ${error}`, "error");
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const resetPassword: RequestHandler = async (req, res) => {
  try {
    const validatedData = resetPasswordSchema.parse(req.body);

    // Verify token and get userId from Redis (automatically deletes after verification)
    const userId = await verifyAndDeletePasswordResetToken(validatedData.token);

    if (!userId) {
      return res.status(400).json({ message: "Invalid or expired reset token" });
    }

    // Hash new password
    const hashedPassword = await hashPassword(validatedData.password);

    // Update user password
    await db.update(users).set({ password: hashedPassword }).where(eq(users.id, userId));

    consoleLog(`Password reset for user ${userId}`, "info");

    return res.json({
      message: "Password reset successful",
    });
  } catch (error: unknown) {
    if (error instanceof Error && error.name === "ZodError") {
      return res.status(400).json({
        message: "Validation error",
        errors: (error as unknown as { issues: unknown[] }).issues,
      });
    }
    consoleLog(`Reset password error: ${error}`, "error");
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const resetPasswordWithOTP: RequestHandler = async (req, res) => {
  try {
    const validatedData = resetPasswordWithOTPSchema.parse(req.body);

    // Verify OTP from Redis (automatically deletes after verification)
    const isValid = await verifyAndDeleteOTP(
      validatedData.email,
      validatedData.code,
      "password_reset"
    );

    if (!isValid) {
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }

    // Find user
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, validatedData.email))
      .limit(1);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Hash new password
    const hashedPassword = await hashPassword(validatedData.password);

    // Update user password
    await db.update(users).set({ password: hashedPassword }).where(eq(users.id, user.id));

    consoleLog(`Password reset with OTP for ${user.email}`, "info");

    return res.json({
      message: "Password reset successful",
    });
  } catch (error: unknown) {
    if (error instanceof Error && error.name === "ZodError") {
      return res.status(400).json({
        message: "Validation error",
        errors: (error as unknown as { issues: unknown[] }).issues,
      });
    }
    consoleLog(`Reset password with OTP error: ${error}`, "error");
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const refreshToken: RequestHandler = async (req, res) => {
  try {
    const refreshTokenValue = req.cookies?.refreshToken;

    if (!refreshTokenValue) {
      return res.status(401).json({ message: "Refresh token not provided" });
    }

    // Verify refresh token
    let decoded;
    try {
      decoded = verifyRefreshToken(refreshTokenValue);
    } catch {
      return res.status(401).json({ message: "Invalid refresh token" });
    }

    // Check if refresh token exists in database and is valid
    const [refreshTokenRecord] = await db
      .select()
      .from(refreshTokens)
      .where(
        and(
          eq(refreshTokens.token, refreshTokenValue),
          eq(refreshTokens.userId, decoded.userId),
          eq(refreshTokens.revoked, false),
          gt(refreshTokens.expiresAt, new Date())
        )
      )
      .limit(1);

    if (!refreshTokenRecord) {
      return res.status(401).json({ message: "Invalid or expired refresh token" });
    }

    // Find user
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, decoded.userId))
      .limit(1);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Generate new access token
    const newAccessToken = generateAccessToken({
      userId: user.id,
      email: user.email,
    });

    // Set new access token in cookie
    const isProduction = process.env.NODE_ENV === "production";
    const accessCookieMaxAge = getCookieMaxAge(JWT_ACCESS_EXPIRES_IN);

    res.cookie("accessToken", newAccessToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? "none" : "lax",
      maxAge: accessCookieMaxAge,
      path: "/",
    });

    consoleLog(`Access token refreshed for user ${user.email}`, "info");

    return res.json({
      message: "Access token refreshed successfully",
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        emailVerified: user.emailVerified,
      },
    });
  } catch (error: unknown) {
    consoleLog(`Refresh token error: ${error}`, "error");
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const logout: RequestHandler = async (req, res) => {
  try {
    const refreshTokenValue = req.cookies?.refreshToken;

    if (refreshTokenValue) {
      // Revoke refresh token
      await db
        .update(refreshTokens)
        .set({ revoked: true })
        .where(eq(refreshTokens.token, refreshTokenValue));
    }

    // Clear cookies
    res.clearCookie("accessToken", { path: "/" });
    res.clearCookie("refreshToken", { path: "/" });

    consoleLog("User logged out", "info");

    return res.json({
      message: "Logged out successfully",
    });
  } catch (error: unknown) {
    consoleLog(`Logout error: ${error}`, "error");
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const googleRedirect: RequestHandler = (_req, res) => {
  return res.json({
    test: "something",
  });
};
