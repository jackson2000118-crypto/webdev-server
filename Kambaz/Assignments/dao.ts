import { v4 as uuidv4 } from "uuid";
import type database from "../Database";
import model from "./model";
import { randomUUID } from "node:crypto";

export type Assignment = (typeof database.assignments)[number] & {
  availableUntil?: string;
  group?: string;
  displayGradeAs?: string;
  submissionType?: string;
  onlineEntryOptions?: string[];
  assignTo?: string;
  notes?: string;
};

export type AssignmentDetails = Omit<Assignment, "_id" | "course">;

// On Your Own (§6.4.4): Create Assignments/schema.ts and model.ts.
// Use the Modules collection as a guide. Keep the string _id and course fields.
// Replace the array operations below with Mongoose find/create/update/delete
// calls, including findAssignmentById for the existing Assignment Editor.
export default function AssignmentsDao() {
  async function findAssignmentsForCourse(courseId: string) {
    return model.find({ course: courseId }).lean();
  }

  async function findAssignmentById(assignmentId: string) {
    return model.findById(assignmentId).lean();
  }

  async function createAssignment(
    courseId: string,
    details: AssignmentDetails
  ) {
    return model.create({
      ...details,
      _id: uuidv4(),
      course: courseId,
    });
  }

  async function updateAssignment(
    assignmentId: string,
    details: AssignmentDetails
  ) {
    return model.findByIdAndUpdate(
      assignmentId,
      { $set: details },
      { new: true, runValidators: true }
    ).lean();
  }

  async function deleteAssignment(assignmentId: string) {
    await model.deleteOne({ _id: assignmentId });
  }

  return {
    findAssignmentsForCourse,
    findAssignmentById,
    createAssignment,
    updateAssignment,
    deleteAssignment,
  };
}