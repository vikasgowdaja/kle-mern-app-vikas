import mongoose from "mongoose";

const studentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 3 },
    email: { type: String, required: true },
    age: {
      type: Number,
      required: true,
      min: 18,
      validate: Number.isInteger,
    },
    course: { type: String, required: true, trim: true },
  },
  {
    toJSON: {
      transform(doc, student) {
        student.id = student._id.toString();
        delete student._id;
        delete student.__v;
        return student;
      },
    },
  },
);

export default mongoose.model("Student", studentSchema);
