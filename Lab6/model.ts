import mongoose from "mongoose";

const schema = new mongoose.Schema({
  _id: String,
  title: { type: String, trim: true, required: true },
  completed: { type: Boolean, default: false },
}, { collection: "todos", versionKey: false });

export default mongoose.model("Todo", schema);
