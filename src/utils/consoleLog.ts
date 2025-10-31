export const consoleLog = (
  message: unknown,
  type: "info" | "error" | "warning" | "debug" = "info",
  timestamp: boolean = true
) => {
  const timestampStr = timestamp ? `[${new Date().toISOString()}] ` : "";

  const colors = {
    info: "\x1b[36m",
    error: "\x1b[31m",
    warning: "\x1b[33m",
    debug: "\x1b[35m",
    reset: "\x1b[0m",
  };

  const typeLabel = `${colors[type]}[${type.toUpperCase()}]${colors.reset}`;
  const formattedMessage = `${timestampStr}${typeLabel} ${message}`;

  switch (type) {
    case "error":
      console.error(formattedMessage);
      break;
    case "warning":
      console.warn(formattedMessage);
      break;
    case "debug":
      console.debug(formattedMessage);
      break;
    case "info":
    default:
      console.log(formattedMessage);
      break;
  }
};
