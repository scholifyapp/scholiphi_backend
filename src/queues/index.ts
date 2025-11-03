import { consoleLog } from "../utils/consoleLog";
import { startEmailWorker } from "./email.queue";

let hasInitialized = false;

export const bootBullMq = () => {
  if (hasInitialized) {
    return;
  }

  const { worker } = startEmailWorker();

  worker.once("ready", () => {
    consoleLog(`BullMQ worker ready for queue ${worker.name}`, "info");
  });

  hasInitialized = true;
  consoleLog("BullMQ queues initialized", "info");
};

