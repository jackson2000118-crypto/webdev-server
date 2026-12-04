import mongoose from "mongoose";
import schema from "./schema";

export { roles, type Role, type User } from "./schema";

export default mongoose.model("User", schema);
