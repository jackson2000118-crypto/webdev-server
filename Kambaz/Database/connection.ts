import mongoose from "mongoose";
import users from "../Users/model";
import courses from "../Courses/model";
import modules from "../Modules/model";
import enrollments from "../Enrollments/model";

export async function connectDatabase() {
  // On Your Own (§6.2.2): Set this key in the Express .env and test the Lab 6 status button.
  const uri = process.env.DATABASE_CONNECTION_STRING;
  if (!uri && process.env.SERVER_ENV === "production") {
    throw new Error("DATABASE_CONNECTION_STRING is required in production.");
  }
  await mongoose.connect(uri || "mongodb://127.0.0.1:27017/kambaz", {
    serverSelectionTimeoutMS: 10000,
  });
  await Promise.all([users.init(), courses.init(), modules.init(), enrollments.init()]);
}
