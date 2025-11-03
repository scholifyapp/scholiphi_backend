import { RedisProvider } from "../utils/redis";
import { consoleLog } from "../utils/consoleLog";

const redis = RedisProvider.getInstance().getClient();

const OTP_EXPIRATION_SECONDS = 15 * 60; // 15 minutes in seconds
const PASSWORD_RESET_EXPIRATION_SECONDS = 15 * 60; // 15 minutes in seconds

// OTP Operations
export const storeOTP = async (
  email: string,
  code: string,
  type: "email_verification" | "password_reset"
): Promise<void> => {
  try {
    const key = `otp:${type}:${email}`;
    await redis.setex(key, OTP_EXPIRATION_SECONDS, code);
    consoleLog(`OTP stored in Redis for ${email}`, "info");
  } catch (error) {
    consoleLog(`Failed to store OTP in Redis: ${error}`, "error");
    throw new Error("Failed to store OTP");
  }
};

export const getOTP = async (
  email: string,
  type: "email_verification" | "password_reset"
): Promise<string | null> => {
  try {
    const key = `otp:${type}:${email}`;
    const code = await redis.get(key);
    return code;
  } catch (error) {
    consoleLog(`Failed to get OTP from Redis: ${error}`, "error");
    return null;
  }
};

export const verifyAndDeleteOTP = async (
  email: string,
  code: string,
  type: "email_verification" | "password_reset"
): Promise<boolean> => {
  try {
    const key = `otp:${type}:${email}`;
    const storedCode = await redis.get(key);

    if (!storedCode || storedCode !== code) {
      return false;
    }

    // Delete OTP after verification
    await redis.del(key);
    consoleLog(`OTP verified and deleted for ${email}`, "info");
    return true;
  } catch (error) {
    consoleLog(`Failed to verify OTP in Redis: ${error}`, "error");
    return false;
  }
};

export const deleteOTP = async (
  email: string,
  type: "email_verification" | "password_reset"
): Promise<void> => {
  try {
    const key = `otp:${type}:${email}`;
    await redis.del(key);
    consoleLog(`OTP deleted for ${email}`, "info");
  } catch (error) {
    consoleLog(`Failed to delete OTP from Redis: ${error}`, "error");
  }
};

// Password Reset Token Operations
export const storePasswordResetToken = async (
  userId: string,
  token: string
): Promise<void> => {
  try {
    const key = `password_reset:${token}`;
    await redis.setex(key, PASSWORD_RESET_EXPIRATION_SECONDS, userId);
    consoleLog(`Password reset token stored in Redis for user ${userId}`, "info");
  } catch (error) {
    consoleLog(`Failed to store password reset token in Redis: ${error}`, "error");
    throw new Error("Failed to store password reset token");
  }
};

export const getPasswordResetUserId = async (token: string): Promise<string | null> => {
  try {
    const key = `password_reset:${token}`;
    const userId = await redis.get(key);
    return userId;
  } catch (error) {
    consoleLog(`Failed to get password reset token from Redis: ${error}`, "error");
    return null;
  }
};

export const verifyAndDeletePasswordResetToken = async (
  token: string
): Promise<string | null> => {
  try {
    const key = `password_reset:${token}`;
    const userId = await redis.get(key);

    if (!userId) {
      return null;
    }

    // Delete token after verification
    await redis.del(key);
    consoleLog(`Password reset token verified and deleted for user ${userId}`, "info");
    return userId;
  } catch (error) {
    consoleLog(`Failed to verify password reset token in Redis: ${error}`, "error");
    return null;
  }
};

export const deletePasswordResetToken = async (token: string): Promise<void> => {
  try {
    const key = `password_reset:${token}`;
    await redis.del(key);
    consoleLog(`Password reset token deleted`, "info");
  } catch (error) {
    consoleLog(`Failed to delete password reset token from Redis: ${error}`, "error");
  }
};

