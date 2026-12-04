import { randomUUID } from "node:crypto";
import model from "./model";

export const findTodos = (completed: boolean) =>
  model.find(completed ? { completed: true } : {}).lean();
export const findTodoById = (id: string) => model.findById(id).lean();
export const createTodo = (title: string) => model.create({ _id: randomUUID(), title });
export const updateTodo = (id: string, updates: { title?: string; completed?: boolean }) =>
  model.findByIdAndUpdate(id, { $set: updates }, { new: true, runValidators: true }).lean();
export const deleteTodo = (id: string) => model.deleteOne({ _id: id });
