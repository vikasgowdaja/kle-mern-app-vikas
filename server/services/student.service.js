import mongoose from "mongoose";
import Student from "../models/student.model.js";

export async function listStudents({ course, page = 1, limit = 5, sort = "name" }) {
  const filter = {};

  if (course) {
    const escapedCourse = course.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.course = { $regex: `^${escapedCourse}$`, $options: "i" };
  }

  let order = {};
  if (sort === "name") {
    order = { name: 1 };
  } else if (sort === "age") {
    order = { age: 1 };
  } else if (sort === "-age") {
    order = { age: -1 };
  }

  const [data, total] = await Promise.all([
    Student.find(filter)
      .sort(order)
      .skip((page - 1) * limit)
      .limit(limit),
    Student.countDocuments(filter),
  ]);

  return {
    page,
    limit,
    total,
    data,
  };
}

export function findStudent(id) {
  if (!mongoose.isObjectIdOrHexString(id)) return null;
  return Student.findById(id);
}

export function addStudent(student) {
  return Student.create(student);
}

export function editStudent(id, updates) {
  if (!mongoose.isObjectIdOrHexString(id)) return null;
  return Student.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  });
}

export function removeStudent(id) {
  if (!mongoose.isObjectIdOrHexString(id)) return null;
  return Student.findByIdAndDelete(id);
}
