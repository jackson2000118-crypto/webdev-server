import { randomUUID } from "node:crypto";
import model from "./model";

export const findModulesForCourse = (course: string) => model.find({ course }).lean();
export const createModule = (module: { name: string; course: string }) =>
  model.create({ ...module, _id: randomUUID() });
export const deleteModule = (id: string) => model.deleteOne({ _id: id });
export const updateModule = (
  id: string,
  updates: { name?: string; description?: string },
) => model.findByIdAndUpdate(id, { $set: updates }, {
  new: true,
  runValidators: true,
}).lean();
