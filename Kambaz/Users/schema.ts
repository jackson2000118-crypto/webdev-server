import mongoose from "mongoose";

export const roles = ["USER", "STUDENT", "FACULTY", "TA", "ADMIN"] as const;
export type Role = (typeof roles)[number];

const schema = new mongoose.Schema({
  _id: { type: String, required: true },
  username: { type: String, trim: true, required: true, unique: true },
  password: { type: String, required: true, select: false },
  firstName: { type: String, default: "" },
  lastName: { type: String, default: "" },
  email: { type: String, default: "" },
  role: { type: String, enum: roles, default: "STUDENT" },
  loginId: { type: String, default: "" },
  section: { type: String, default: "" },
  lastActivity: { type: String, default: "" },
  totalActivity: { type: String, default: "00:00:00" },
}, { collection: "users", versionKey: false });

export type User = Omit<mongoose.InferSchemaType<typeof schema>, "password">;

export default schema;
