import type { Express, Request, RequestHandler, Response } from "express";
import "express-session";
import * as dao from "./dao";
import { roles, type Role, type User } from "./model";

declare module "express-session" {
  interface SessionData {
    currentUser?: User;
  }
}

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

function currentUser(req: Request) {
  const id = req.session.currentUser?._id;
  return id ? dao.findUserById(id) : null;
}

async function endSession(req: Request, res: Response) {
  await new Promise<void>((resolve, reject) => {
    req.session.destroy((error) => error ? reject(error) : resolve());
  });
  res.clearCookie("connect.sid");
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

  const register = (usersEndpoint: boolean): RequestHandler => async (req, res) => {
    const admin = usersEndpoint && Boolean(req.session.currentUser);
    if (admin && (await currentUser(req))?.role !== "ADMIN") {
      res.sendStatus(403);
      return;
    }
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
    res.status(usersEndpoint ? 201 : 200).json(user);
  };

  app.post("/api/users/signup", register(false));
  app.post("/api/users", register(true));

  app.get("/api/users/profile", async (req, res) => {
    const user = await currentUser(req);
    if (!user) {
      res.sendStatus(401);
      return;
    }
    res.json(user);
  });

  app.get("/api/users", async (req, res) => {
    const { role, name } = req.query;
    res.json(await dao.findUsers(
      await currentUser(req),
      typeof role === "string" ? role : undefined,
      typeof name === "string" ? name.trim() : undefined,
    ));
  });

  app.get<{ userId: string }>("/api/users/:userId", async (req, res) => {
    const { userId } = req.params;
    const viewer = await currentUser(req);
    const user = viewer?.role === "ADMIN" ? await dao.findUserById(userId)
      : viewer?._id === userId ? viewer : await dao.findSampleProfile(userId);
    if (!user) {
      res.sendStatus(404);
      return;
    }
    res.json(user);
  });

  app.put("/api/users/:userId", async (req, res) => {
    const { userId } = req.params;
    const currentId = req.session.currentUser?._id;
    const viewer = await currentUser(req);
    if (!viewer) {
      res.sendStatus(401);
      return;
    }
    if (currentId !== userId && viewer.role !== "ADMIN") {
      res.sendStatus(403);
      return;
    }
    const details = userDetails(req.body);
    if (viewer.role !== "ADMIN" && details.role === "ADMIN") {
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

  app.delete<{ userId: string }>("/api/users/:userId", async (req, res) => {
    const viewer = await currentUser(req);
    if (!viewer) {
      res.sendStatus(401);
      return;
    }
    const deletingOwnAccount = viewer._id === req.params.userId;
    if (viewer.role !== "ADMIN" && !deletingOwnAccount) {
      res.sendStatus(403);
      return;
    }
    if (viewer.role === "ADMIN" && deletingOwnAccount) {
      res.status(400).json({ message: "You cannot delete your own account." });
      return;
    }
    await dao.deleteUser(req.params.userId);
    if (deletingOwnAccount) await endSession(req, res);
    res.sendStatus(200);
  });

  app.post("/api/users/signout", async (req, res) => {
    await endSession(req, res);
    res.sendStatus(200);
  });
}
