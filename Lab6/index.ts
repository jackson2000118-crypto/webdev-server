import { Router, type Express } from "express";
import mongoose from "mongoose";
import * as dao from "./dao";

export default function Lab6(app: Express) {
  const router = Router();

  router.get("/status", async (_req, res) => {
    const { db, readyState } = mongoose.connection;
    let connected = readyState === 1 && db !== undefined;
    try {
      if (connected) await db?.command({ ping: 1 });
    } catch {
      connected = false;
    }

    res.status(connected ? 200 : 503).json({
      connected,
      mongo: connected,
      ...(!process.env.DATABASE_CONNECTION_STRING?.trim() && {
        note: "DATABASE_CONNECTION_STRING not set",
      }),
    });
  });

  router.get("/todos", async (req, res) => {
    res.json(await dao.findTodos(req.query.completed === "true"));
  });

  router.get("/todos/:id", async (req, res) => {
    const todo = await dao.findTodoById(req.params.id);
    if (!todo) {
      res.sendStatus(404);
      return;
    }
    res.json(todo);
  });

  router.post("/todos", async (req, res) => {
    const title = req.body?.title;
    if (typeof title !== "string" || !title.trim()) {
      res.status(400).json({ message: "A title is required." });
      return;
    }
    res.status(201).json(await dao.createTodo(title));
  });

  router.put("/todos/:id", async (req, res) => {
    const { title, completed } = req.body ?? {};
    if (
      (title === undefined && completed === undefined) ||
      (title !== undefined && (typeof title !== "string" || !title.trim())) ||
      (completed !== undefined && typeof completed !== "boolean")
    ) {
      res.status(400).json({ message: "Invalid todo details." });
      return;
    }
    const todo = await dao.updateTodo(req.params.id, { title, completed });
    if (!todo) {
      res.sendStatus(404);
      return;
    }
    res.json(todo);
  });

  router.delete("/todos/:id", async (req, res) => {
    await dao.deleteTodo(req.params.id);
    res.sendStatus(200);
  });

  app.use(["/lab6", "/api/lab6"], router);
}
