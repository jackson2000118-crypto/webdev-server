import type { Express, Request, Response } from "express";
import * as courses from "./dao";
import * as enrollments from "../Enrollments/dao";

export default function CourseRoutes(app: Express) {
  app.get("/api/courses", async (req, res) => {
    res.json(await courses.findAllCourses());
  });

  app.post("/api/courses", async (req, res) => {
    if (typeof req.body?.name !== "string" || !req.body.name.trim()) {
      res.status(400).json({ message: "A course name is required." });
      return;
    }
    const course = await courses.createCourse({ ...req.body, name: req.body.name.trim() });
    res.status(201).json(course);
  });

  app.get("/api/users/:userId/courses", async (req, res) => {
    const { userId } = req.params;
    const id = userId === "current" ? req.session.currentUser?._id : userId;
    if (!id) {
      res.sendStatus(401);
      return;
    }
    res.json(await enrollments.findCoursesForUser(id));
  });

  app.get("/api/courses/:courseId/users", async (req, res) => {
    if (!req.session.currentUser) {
      res.sendStatus(401);
      return;
    }
    res.json(await enrollments.findUsersForCourse(req.params.courseId));
  });

  app.post("/api/users/current/courses", async (req, res) => {
    const currentUser = req.session.currentUser;
    if (!currentUser) {
      res.sendStatus(401);
      return;
    }
    const course = await courses.createCourse(req.body);
    try {
      await enrollments.enrollUserInCourse(currentUser._id, course._id!);
    } catch (error) {
      await courses.deleteCourse(course._id!);
      throw error;
    }
    res.json(course);
  });

  app.delete("/api/courses/:courseId", async (req, res) => {
    await courses.deleteCourse(req.params.courseId);
    res.sendStatus(200);
  });

  const updateCourse = async (req: Request<{ courseId: string }>, res: Response) => {
    const course = await courses.updateCourse(req.params.courseId, req.body);
    if (!course) {
      res.status(404).json({ message: "Course not found." });
      return;
    }
    res.json(course);
  };

  app.put("/api/courses/:courseId", updateCourse);
}
