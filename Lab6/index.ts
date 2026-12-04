import type { Express } from "express";
import mongoose from "mongoose";
import * as dao from "./dao";

export default function Lab6(app: Express) {
  const base = "/api/lab6/todos";

  app.get("/api/lab6/status", async (_req, res) => {
    try {
      await mongoose.connection.db?.command({ ping: 1 });
      const connected = mongoose.connection.readyState === 1;
      res.status(connected ? 200 : 503).json({ connected });
    } catch {
      res.status(503).json({ connected: false });
    }
  });

  app.get(base, async (req, res) => {
    res.json(await dao.findTodos(req.query.completed === "true"));
  });

  app.get(`${base}/:id`, async (req, res) => {
    const todo = await dao.findTodoById(req.params.id);
    if (!todo) {
      res.sendStatus(404);
      return;
    }
    res.json(todo);
  });

  app.post(base, async (req, res) => {
    const title = req.body?.title;
    if (typeof title !== "string" || !title.trim()) {
      res.status(400).json({ message: "A title is required." });
      return;
    }
    res.status(201).json(await dao.createTodo(title));
  });

  app.put(`${base}/:id`, async (req, res) => {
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

  app.delete(`${base}/:id`, async (req, res) => {
    await dao.deleteTodo(req.params.id);
    res.sendStatus(200);
  });
}
