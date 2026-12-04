import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    course: { type: String, ref: "Course", required: true },
    title: { type: String, required: true },
    points: { type: Number, required: true, min: 0 },

    description: String,
    due: String,
    available: String,
    availableUntil: String,
    group: String,
    displayGradeAs: String,
    submissionType: String,
    onlineEntryOptions: [String],
    assignTo: String,
    notes: String,
  },
  {
    collection: "assignments",
    versionKey: false,
  },
);

export default schema;