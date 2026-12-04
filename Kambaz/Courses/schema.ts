import mongoose from "mongoose";

const schema = new mongoose.Schema({
  _id: String,
  name: { type: String, required: true },
  number: String,
  startDate: String,
  endDate: String,
  department: String,
  credits: Number,
  description: String,
  term: String,
  image: String,
}, { collection: "courses", versionKey: false });

export default schema;
