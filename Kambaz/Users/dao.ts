import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import enrollmentModel from "../Enrollments/model";
import model, { roles, type User } from "./model";

type UserDetails = Partial<Omit<User, "_id">> & { password?: string };

export const hashPassword = (password: string) => {
  const salt = randomBytes(16).toString("hex");
  return `scrypt:${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
};

const withoutPassword = ({ password: _password, ...user }: User & { password?: string }) => user;

export async function findUserByCredentials(username: string, password: string) {
  const user = await model.findOne({ username }).select("+password").lean();
  if (!user) return null;

  if (user.password.startsWith("scrypt:")) {
    const [, salt, digest] = user.password.split(":");
    const expected = Buffer.from(digest, "hex");
    const derived = scryptSync(password, salt, 64);
    return expected.length === derived.length && timingSafeEqual(expected, derived)
      ? withoutPassword(user)
      : null;
  }

  if (user.password !== password) return null;
  await model.updateOne({ _id: user._id, password }, {
    $set: { password: hashPassword(password) },
  });
  return withoutPassword(user);
}

export const findUserById = (id: string) => model.findById(id).lean();

export async function findUsers(role?: string, name?: string) {
  const selectedRole = roles.find((candidate) => candidate === role);
  if (role && !selectedRole) return [];

  const literalName = name?.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = literalName ? new RegExp(literalName, "i") : undefined;
  return model.find({
    ...(selectedRole ? { role: selectedRole } : {}),
    ...(pattern ? { $or: [{ firstName: pattern }, { lastName: pattern }] } : {}),
  }).lean();
}

export async function createUser(details: UserDetails & { username: string; password: string }) {
  const user = await model.create({
    ...details,
    _id: randomUUID(),
    password: hashPassword(details.password),
  });
  return withoutPassword(user.toObject());
}

export const updateUser = (id: string, details: UserDetails) => {
  const { password, ...updates } = details;
  return model.findByIdAndUpdate(id, {
    $set: { ...updates, ...(password ? { password: hashPassword(password) } : {}) },
  }, { new: true, runValidators: true }).lean();
};

export async function deleteUser(id: string) {
  await model.deleteOne({ _id: id });
  await enrollmentModel.deleteMany({ user: id });
}
