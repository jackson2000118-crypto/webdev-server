import { randomUUID } from "node:crypto";
import model from "./model";
import enrollments from "../Enrollments/model";
import modules from "../Modules/model";
import type database from "../Database";

type Course = (typeof database.courses)[number];

export const findAllCourses = () => model.find().lean();
export const findCourseById = (id: string) => model.findById(id).lean();
export const createCourse = (course: Omit<Course, "_id">) =>
  model.create({ ...course, _id: randomUUID() });

export const updateCourse = (courseId: string, course: Partial<Course>) => {
  const updates = { ...course };
  delete updates._id;
  return model.findByIdAndUpdate(courseId, { $set: updates }, {
    new: true,
    runValidators: true,
  }).lean();
};

export async function deleteCourse(courseId: string) {
  await model.deleteOne({ _id: courseId });
  await Promise.all([
    enrollments.deleteMany({ course: courseId }),
    modules.deleteMany({ course: courseId }),
  ]);
}
