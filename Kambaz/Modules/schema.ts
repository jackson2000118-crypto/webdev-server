import mongoose from "mongoose";

const lessonSchema = new mongoose.Schema({
  _id: String,
  name: String,
  description: String,
  module: String,
});

const schema = new mongoose.Schema({
  _id: String,
  name: { type: String, required: true },
  description: { type: String, default: "" },
  course: { type: String, ref: "Course", required: true, index: true },
  lessons: [lessonSchema],
}, { collection: "modules", versionKey: false });

export default schema;
