import app from "./app.js";
import { env } from "./env.config.js";

app.listen(env.port, () => {
  console.log(`Server listening on port ${env.port}`);
});