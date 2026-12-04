import { randomUUID } from "node:crypto";
import model from "./model";
import type courseModel from "../Courses/model";
import type { User } from "../Users/model";

export const enrollUserInCourse = (user: string, course: string) =>
  model.findOneAndUpdate(
    { user, course },
    { $setOnInsert: { _id: randomUUID() } },
    { new: true, upsert: true },
  ).lean();

export const unenrollUserFromCourse = (user: string, course: string) =>
  model.deleteOne({ user, course });

export async function findCoursesForUser(user: string) {
  type Course = ReturnType<InstanceType<typeof courseModel>["toObject"]>;
  const enrollments = await model.find({ user })
    .populate<{ course: Course | null }>("course").lean();
  return enrollments.flatMap(({ course }) => course ? [course] : []);
}

export async function findUsersForCourse(course: string) {
  const enrollments = await model.find({ course })
    .populate<{ user: User | null }>("user").lean();
  return enrollments.flatMap(({ user }) => user ? [user] : []);
}
