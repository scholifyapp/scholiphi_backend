import { Resend } from "resend";
import { RESEND_API_KEY, RESEND_FROM_EMAIL } from "../envVars";
import { consoleLog } from "../utils/consoleLog";
import { enqueueOTPEmail, enqueuePasswordResetEmail } from "../queues/email.queue";

const resend = new Resend(RESEND_API_KEY);

export interface SendOTPEmailParams {
  email: string;
  otp: string;
  type: "email_verification" | "password_reset";
}

export interface SendPasswordResetEmailParams {
  email: string;
  resetToken: string;
  firstName?: string;
}

export const sendOTPEmail = async ({
  email,
  otp,
  type,
}: SendOTPEmailParams): Promise<void> => {
  try {
    const subject =
      type === "email_verification"
        ? "Verify your email address"
        : "Password reset verification code";

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>${subject}</title>
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background-color: #f4f4f4; padding: 20px; border-radius: 5px;">
            <h2 style="color: #333; margin-top: 0;">${subject}</h2>
            <p>Your verification code is:</p>
            <div style="background-color: #fff; padding: 20px; border-radius: 5px; text-align: center; margin: 20px 0;">
              <h1 style="color: #007bff; font-size: 32px; letter-spacing: 5px; margin: 0;">${otp}</h1>
            </div>
            <p>This code will expire in 10 minutes.</p>
            <p style="color: #666; font-size: 12px; margin-top: 20px;">
              If you didn't request this code, please ignore this email.
            </p>
          </div>
        </body>
      </html>
    `;

    await resend.emails.send({
      from: RESEND_FROM_EMAIL,
      to: email,
      subject,
      html,
    });

    consoleLog(`OTP email sent to ${email}`, "info");
  } catch (error) {
    consoleLog(`Failed to send OTP email to ${email}: ${error}`, "error");
    throw new Error("Failed to send email");
  }
};

export const sendPasswordResetEmail = async ({
  email,
  resetToken,
  firstName = "User",
}: SendPasswordResetEmailParams): Promise<void> => {
  try {
    const resetUrl = `${process.env.FRONTEND_URL || "http://localhost:3000"}/forgot-password?token=${resetToken}`;

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Reset Your Password</title>
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background-color: #f4f4f4; padding: 20px; border-radius: 5px;">
            <h2 style="color: #333; margin-top: 0;">Reset Your Password</h2>
            <p>Hello ${firstName},</p>
            <p>We received a request to reset your password. Click the button below to reset it:</p>
            <div style="text-align: center; margin: 30px 0;">
              <a href="${resetUrl}" style="background-color: #007bff; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block;">
                Reset Password
              </a>
            </div>
            <p>Or copy and paste this link into your browser:</p>
            <p style="word-break: break-all; color: #007bff;">${resetUrl}</p>
            <p>This link will expire in 1 hour.</p>
            <p style="color: #666; font-size: 12px; margin-top: 20px;">
              If you didn't request a password reset, please ignore this email.
            </p>
          </div>
        </body>
      </html>
    `;

    await resend.emails.send({
      from: RESEND_FROM_EMAIL,
      to: email,
      subject: "Reset Your Password",
      html,
    });

    consoleLog(`Password reset email sent to ${email}`, "info");
  } catch (error) {
    consoleLog(`Failed to send password reset email to ${email}: ${error}`, "error");
    throw new Error("Failed to send email");
  }
};

// Queue wrapper functions (use these in controllers)
export const queueOTPEmail = async (params: SendOTPEmailParams): Promise<void> => {
  await enqueueOTPEmail(params);
};

export const queuePasswordResetEmail = async (params: SendPasswordResetEmailParams): Promise<void> => {
  await enqueuePasswordResetEmail(params);
};
