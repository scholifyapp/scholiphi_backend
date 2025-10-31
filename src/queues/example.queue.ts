import { JobsOptions, QueueEvents, Worker } from "bullmq";

import { consoleLog } from "../utils/consoleLog";
import { createQueue, createQueueEvents, createWorker } from "./queueFactory";

export const EXAMPLE_QUEUE_NAME = "example";

export type ExampleJobData = {
  recipient: string;
  payload: Record<string, unknown>;
};

export type ExampleJobResult = void;

export const exampleQueue = createQueue<ExampleJobData, ExampleJobResult>(
  EXAMPLE_QUEUE_NAME
);

let exampleQueueEvents: QueueEvents | null = null;
let exampleWorker: Worker<ExampleJobData, ExampleJobResult, string> | null = null;

export const startExampleWorker = () => {
  if (!exampleQueueEvents) {
    exampleQueueEvents = createQueueEvents(EXAMPLE_QUEUE_NAME);
  }

  if (!exampleWorker) {
    exampleWorker = createWorker<ExampleJobData, ExampleJobResult>(
      EXAMPLE_QUEUE_NAME,
      async (job) => {
        consoleLog(
          `Processing example job ${job.id} for ${job.data.recipient}`,
          "info"
        );
      }
    );
  }

  const events = exampleQueueEvents;
  const worker = exampleWorker;

  if (!events || !worker) {
    throw new Error("Failed to initialize example queue worker");
  }

  return {
    worker,
    events,
  };
};

export const enqueueExampleJob = async (
  data: ExampleJobData,
  options?: JobsOptions
) => exampleQueue.add("process-example", data, options);

