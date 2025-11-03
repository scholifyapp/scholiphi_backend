import { createQueue, createWorker } from "./queueFactory";
import { sendOTPEmail, sendPasswordResetEmail } from "../services/email.service";
import { SendOTPEmailParams, SendPasswordResetEmailParams } from "../services/email.service";
import { bullMqConnection } from "./bullmq.config";

export interface OTPEmailJobData {
  type: "otp";
  data: SendOTPEmailParams;
}

export interface PasswordResetEmailJobData {
  type: "password_reset";
  data: SendPasswordResetEmailParams;
}

export type EmailJobData = OTPEmailJobData | PasswordResetEmailJobData;

export const emailQueue = createQueue<EmailJobData>("email");

const emailProcessor = async (job: { data: EmailJobData }) => {
  const { type, data } = job.data;

  if (type === "otp") {
    await sendOTPEmail(data);
  } else if (type === "password_reset") {
    await sendPasswordResetEmail(data);
  }
};

export const startEmailWorker = () => {
  const worker = createWorker<EmailJobData>("email", emailProcessor, {
    limiter: {
      max: 10, // Max 10 emails per second
      duration: 1000,
    },
    connection: bullMqConnection,
  });

  return { worker, queue: emailQueue };
};

export const enqueueOTPEmail = async (data: SendOTPEmailParams) => {
  return await emailQueue.add(
    "send-otp-email",
    { type: "otp", data },
    {
      attempts: 3,
      backoff: {
        type: "exponential",
        delay: 2000,
      },
    }
  );
};

export const enqueuePasswordResetEmail = async (data: SendPasswordResetEmailParams) => {
  return await emailQueue.add(
    "send-password-reset-email",
    { type: "password_reset", data },
    {
      attempts: 3,
      backoff: {
        type: "exponential",
        delay: 2000,
      },
    }
  );
};

