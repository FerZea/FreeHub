import "dotenv/config";
import { Server } from "./models/server.js";
import { dbConnection } from "./database/config.js";
import { jwtSecret } from "./security/token.js";

try {
  jwtSecret();
  await dbConnection();
  new Server().listen();
} catch (error) {
  console.error("No se pudo iniciar FreeHub.", error);
  process.exitCode = 1;
}
