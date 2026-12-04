import type { Express, Request, RequestHandler } from "express";
import "express-session";
import * as dao from "./dao";
import { roles, type Role, type User } from "./model";

declare module "express-session" {
  interface SessionData {
    currentUser?: User;
  }
}

const requireAdmin: RequestHandler = async (req, res, next) => {
  const id = req.session.currentUser?._id;
  if (!id) {
    res.sendStatus(401);
    return;
  }
  if ((await dao.findUserById(id))?.role !== "ADMIN") {
    res.sendStatus(403);
    return;
  }
  next();
};

function userDetails(body: Record<string, unknown> | undefined) {
  const details: Partial<Omit<User, "_id">> & { password?: string } = {};
  const fields = ["username", "password", "firstName", "lastName", "email", "loginId", "section"] as const;
  for (const key of fields) {
    const value = body?.[key];
    if (typeof value === "string") {
      details[key] = key === "password" ? value : value.trim();
    }
  }
  if (roles.includes(body?.role as Role)) details.role = body?.role as Role;
  return details;
}

async function startSession(req: Request, user: User) {
  await new Promise<void>((resolve, reject) => {
    req.session.regenerate((error) => error ? reject(error) : resolve());
  });
  req.session.currentUser = user;
}

export default function UserRoutes(app: Express) {
  app.post("/api/users/signin", async (req, res) => {
    const { username, password } = userDetails(req.body);
    const user = username && password ? await dao.findUserByCredentials(username, password) : null;
    if (!user) {
      res.status(401).json({ message: "Invalid username or password." });
      return;
    }
    await startSession(req, user);
    res.json(user);
  });

  const register = (admin: boolean): RequestHandler => async (req, res) => {
    const details = userDetails(req.body);
    const { username, password } = details;
    if (!username || !password) {
      res.status(400).json({ message: "A username and password are required." });
      return;
    }
    const user = await dao.createUser({
      ...details, username, password, role: admin ? details.role : "STUDENT",
    });
    if (!admin) await startSession(req, user);
    res.status(admin ? 201 : 200).json(user);
  };

  app.post("/api/users/signup", register(false));
  app.post("/api/users", requireAdmin, register(true));

  app.get("/api/users/profile", async (req, res) => {
    const id = req.session.currentUser?._id;
    const user = id ? await dao.findUserById(id) : null;
    if (!user) {
      res.sendStatus(401);
      return;
    }
    res.json(user);
  });

  app.get("/api/users", requireAdmin, async (req, res) => {
    const { role, name } = req.query;
    res.json(await dao.findUsers(
      typeof role === "string" ? role : undefined,
      typeof name === "string" ? name.trim() : undefined,
    ));
  });

  app.get<{ userId: string }>("/api/users/:userId", requireAdmin, async (req, res) => {
    const user = await dao.findUserById(req.params.userId);
    if (!user) {
      res.sendStatus(404);
      return;
    }
    res.json(user);
  });

  app.put("/api/users/:userId", async (req, res) => {
    const { userId } = req.params;
    const currentId = req.session.currentUser?._id;
    const currentUser = currentId ? await dao.findUserById(currentId) : null;
    if (!currentUser) {
      res.sendStatus(401);
      return;
    }
    if (currentId !== userId && currentUser.role !== "ADMIN") {
      res.sendStatus(403);
      return;
    }
    const details = userDetails(req.body);
    if (currentUser.role !== "ADMIN" && details.role === "ADMIN") {
      res.sendStatus(403);
      return;
    }
    const updated = await dao.updateUser(userId, details);
    if (!updated) {
      res.sendStatus(404);
      return;
    }
    if (currentId === userId) req.session.currentUser = updated;
    res.json(updated);
  });

  app.delete<{ userId: string }>("/api/users/:userId", requireAdmin, async (req, res) => {
    if (req.params.userId === req.session.currentUser?._id) {
      res.status(400).json({ message: "You cannot delete your own account." });
      return;
    }
    await dao.deleteUser(req.params.userId);
    res.sendStatus(200);
  });

  app.post("/api/users/signout", (req, res, next) => {
    req.session.destroy((error) => {
      if (error) {
        next(error);
        return;
      }
      res.clearCookie("connect.sid");
      res.sendStatus(200);
    });
  });
}
