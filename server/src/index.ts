import { createApp } from "./app.js";
import { env } from "./env.js";

const app = createApp();

app.listen(env.port, () => {
  console.log(`Study Planner API running on http://localhost:${env.port}`);
});
