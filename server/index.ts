import app from "./app.js";
import { env } from "./env.config.js";
import { logger } from "./logger.js";

app.listen(env.port, () => {
  logger.info({ port: env.port, nodeEnv: env.nodeEnv }, "Server listening");
});