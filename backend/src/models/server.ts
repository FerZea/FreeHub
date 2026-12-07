import express, { type Application } from "express";

import { handleError } from "../middlewares/error.middleware.js";
import resourcesRouter from "../routes/resources.routes.js";
import classificationRouter from "../routes/classification.routes.js";
import authRouter from "../routes/auth.routes.js";
import commentsRouter from "../routes/comments.routes.js";
import usersRouter from "../routes/users.routes.js";

export class Server {
  private app: Application;
  private port: number;

  constructor() {
    this.app = express();
    this.port = Number(process.env.PORT ?? 3000);

    this.middleware();
    this.routes();
    this.app.use(handleError);
  }

  private middleware(): void {
    this.app.use(express.json());
  }

  private routes(): void {
    this.app.get("/api/salud", (_req, res) => {
      res.json({ mensaje: "Backend de FreeHub funcionando" });
    });

    this.app.use("/api/resources", resourcesRouter);
    this.app.use("/api/auth", authRouter);
    this.app.use("/api/comments", commentsRouter);
    this.app.use("/api/users", usersRouter);
    this.app.use("/api", classificationRouter);
    this.app.use("/api", (_req, res) => {
      res.status(404).json({ message: "Route not found." });
    });
  }

  public listen(): void {
    this.app.listen(this.port, "127.0.0.1", () => {
      console.log(`Servidor en http://127.0.0.1:${this.port}`);
    });
  }
}
