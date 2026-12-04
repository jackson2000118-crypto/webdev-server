import mongoose from "mongoose";

const schema = new mongoose.Schema({
  _id: String,
  user: { type: String, ref: "User", required: true },
  course: { type: String, ref: "Course", required: true, index: true },
}, { collection: "enrollments", versionKey: false });

schema.index({ user: 1, course: 1 }, { unique: true });

export default schema;
