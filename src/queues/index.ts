import { consoleLog } from "../utils/consoleLog";
import { enqueueExampleJob, startExampleWorker } from "./example.queue";

let hasInitialized = false;

export const bootBullMq = () => {
  if (hasInitialized) {
    return;
  }

  const { worker } = startExampleWorker();

  worker.once("ready", () => {
    consoleLog(`BullMQ worker ready for queue ${worker.name}`, "info");
  });

  hasInitialized = true;
  consoleLog("BullMQ queues initialized", "info");
};

export const exampleJobs = {
  enqueue: enqueueExampleJob,
};

