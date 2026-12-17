import { z } from "zod";
import * as studentService from "../services/student.service.js";

const studentSchema = z.object({
  name: z.string().trim().min(3),
  email: z.email(),
  age: z.number().int().min(18),
  course: z.string().trim().min(1),
});

function validationError(error) {
  const err = new Error("Invalid student data");
  err.status = 400;
  err.details = error.issues;
  return err;
}

export async function getStudents(req, res) {
  const page = req.query.page === undefined ? 1 : Number(req.query.page);
  const limit = req.query.limit === undefined ? 5 : Number(req.query.limit);

  if (
    !Number.isSafeInteger(page) ||
    !Number.isSafeInteger(limit) ||
    page < 1 ||
    limit < 1 ||
    !Number.isSafeInteger((page - 1) * limit)
  ) {
    return res.status(400).json({
      success: false,
      message: "page and limit must be positive safe integers",
    });
  }

  if (req.query.course !== undefined && typeof req.query.course !== "string") {
    return res.status(400).json({
      success: false,
      message: "course must be a string",
    });
  }

  const result = await studentService.listStudents({
    course: req.query.course,
    page,
    limit,
    sort: req.query.sort,
  });
  res.status(200).json({ success: true, ...result });
}

export async function getStudent(req, res) {
  const student = await studentService.findStudent(req.params.id);
  if (!student) {
    return res.status(404).json({ success: false, message: "Student not found" });
  }
  res.status(200).json({ success: true, data: student });
}

export async function createStudent(req, res, next) {
  const result = studentSchema.safeParse(req.body);
  if (!result.success) return next(validationError(result.error));

  const student = await studentService.addStudent(result.data);
  res.status(201).json({ success: true, data: student });
}

export async function updateStudent(req, res, next) {
  const result = studentSchema.safeParse(req.body);
  if (!result.success) return next(validationError(result.error));

  const student = await studentService.editStudent(req.params.id, result.data);
  if (!student) {
    return res.status(404).json({ success: false, message: "Student not found" });
  }
  res.status(200).json({ success: true, data: student });
}

export async function deleteStudent(req, res) {
  const student = await studentService.removeStudent(req.params.id);
  if (!student) {
    return res.status(404).json({ success: false, message: "Student not found" });
  }
  res.status(200).json({ success: true, message: "Student deleted", data: student });
}
