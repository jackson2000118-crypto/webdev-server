import mongoose from "mongoose";
import users from "../Users/model";
import courses from "../Courses/model";
import modules from "../Modules/model";
import enrollments from "../Enrollments/model";

export async function connectDatabase() {
  const uri = process.env.DATABASE_CONNECTION_STRING;

  if (!uri && process.env.SERVER_ENV === "production") {
    throw new Error("DATABASE_CONNECTION_STRING is required in production.");
  }

  await mongoose.connect(uri || "mongodb://127.0.0.1:27017/kambaz", {
    dbName: "kambaz",
    serverSelectionTimeoutMS: 10000,
  });

  await Promise.all([
    users.init(),
    courses.init(),
    modules.init(),
    enrollments.init(),
  ]);

  console.log("MongoDB database:", mongoose.connection.name);
  console.log("Courses in MongoDB:", await courses.countDocuments());
}