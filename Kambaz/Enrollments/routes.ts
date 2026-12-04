import type { Express, Request, Response } from "express";
import { findCourseById } from "../Courses/dao";
import * as dao from "./dao";

type EnrollmentParams = {
  uid: string;
  cid: string;
};

export default function EnrollmentRoutes(
  app: Express
) {

  const enrollIntoCourse = async (
    req: Request<EnrollmentParams>,
    res: Response
  ) => {
    const currentUser = req.session.currentUser;

    if (!currentUser) {
      res.sendStatus(401);
      return;
    }

    const userId =
      req.params.uid === "current"
        ? currentUser._id
        : req.params.uid;

    if (userId !== currentUser._id) {
      res.sendStatus(403);
      return;
    }

    const courseId = req.params.cid;

    const course = await findCourseById(courseId);

    if (!course) {
      res.status(404).json({
        message: "Course not found.",
      });
      return;
    }

    const enrollment = await dao.enrollUserInCourse(
      userId,
      courseId
    );

    res.json(enrollment);
  };

  const unenrollFromCourse = async (
    req: Request<EnrollmentParams>,
    res: Response
  ) => {
    const currentUser = req.session.currentUser;

    if (!currentUser) {
      res.sendStatus(401);
      return;
    }

    const userId =
      req.params.uid === "current"
        ? currentUser._id
        : req.params.uid;

    if (userId !== currentUser._id) {
      res.sendStatus(403);
      return;
    }

    await dao.unenrollUserFromCourse(
      userId,
      req.params.cid
    );

    res.sendStatus(200);
  };

  app.post(
    "/api/users/:uid/courses/:cid",
    enrollIntoCourse
  );

  app.delete(
    "/api/users/:uid/courses/:cid",
    unenrollFromCourse
  );
}