import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";
import mongoose from "mongoose";
import app from "./app.js";
import Student from "./models/student.model.js";
import { listStudents } from "./services/student.service.js";

const input = {
  name: "Test Student",
  email: "student@example.com",
  age: 22,
  course: "MERN",
};

test("student documents validate fields and preserve the API id format", async () => {
  const student = new Student(input);
  await student.validate();
  const json = student.toJSON();
  assert.equal(json.id, student._id.toString());
  assert.equal("_id" in json, false);
  assert.equal("__v" in json, false);

  const invalid = new Student({ ...input, age: 17 });
  await assert.rejects(invalid.validate(), (error) => Boolean(error.errors.age));
});

test("listing uses database filtering, sorting, pagination, and filtered counts", async (t) => {
  let filter;
  let order;
  let skip;
  let limit;
  const query = {
    sort(value) { order = value; return this; },
    skip(value) { skip = value; return this; },
    limit(value) { limit = value; return Promise.resolve([]); },
  };
  t.mock.method(Student, "find", (value) => {
    filter = value;
    return query;
  });
  t.mock.method(Student, "countDocuments", async (value) => {
    assert.deepEqual(value, filter);
    return 7;
  });

  const result = await listStudents({
    course: "C++",
    page: 2,
    limit: 3,
    sort: "-age",
  });
  assert.deepEqual(filter, { course: { $regex: "^C\\+\\+$", $options: "i" } });
  assert.deepEqual(order, { age: -1 });
  assert.equal(skip, 3);
  assert.equal(limit, 3);
  assert.deepEqual(result, { page: 2, limit: 3, total: 7, data: [] });

  await listStudents({});
  assert.deepEqual(filter, {});
  assert.deepEqual(order, { name: 1 });
  assert.equal(skip, 0);
  assert.equal(limit, 5);
});

test("HTTP CRUD awaits MongoDB operations and forwards database errors", async (t) => {
  const student = new Student(input);
  const id = student.id;
  t.mock.method(Student, "find", () => ({
    sort() { return this; },
    skip() { return this; },
    limit() { return Promise.resolve([]); },
  }));
  t.mock.method(Student, "countDocuments", async () => 0);
  const create = t.mock.method(Student, "create", async (value) => {
    assert.deepEqual(value, input);
    return student;
  });
  const find = t.mock.method(Student, "findById", async (value) => {
    assert.equal(value, id);
    return student;
  });
  const update = t.mock.method(Student, "findByIdAndUpdate", async (value, data, options) => {
    assert.equal(value, id);
    assert.deepEqual(options, { new: true, runValidators: true });
    return new Student({ ...data, _id: student._id });
  });
  const remove = t.mock.method(Student, "findByIdAndDelete", async (value) => {
    assert.equal(value, id);
    return student;
  });

  const server = app.listen(0, "127.0.0.1");
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
    server.closeAllConnections();
  }));
  await once(server, "listening");
  const base = `http://127.0.0.1:${server.address().port}/api/v1/students`;
  async function request(path = "", method = "GET", body) {
    const response = await fetch(`${base}${path}`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: response.status, body: await response.json() };
  }

  const emptyList = await request();
  assert.equal(emptyList.status, 200);
  assert.deepEqual(emptyList.body, {
    success: true,
    page: 1,
    limit: 5,
    total: 0,
    data: [],
  });

  const created = await request("", "POST", input);
  assert.equal(created.status, 201);
  assert.deepEqual(created.body, { success: true, data: { ...input, id } });

  const fetched = await request(`/${id}`);
  assert.equal(fetched.status, 200);
  assert.equal(fetched.body.data.id, id);

  const updated = await request(`/${id}`, "PUT", { ...input, age: 23 });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.data.age, 23);

  const deleted = await request(`/${id}`, "DELETE");
  assert.equal(deleted.status, 200);
  assert.equal(deleted.body.data.id, id);
  assert.equal(create.mock.callCount(), 1);
  assert.equal(find.mock.callCount(), 1);
  assert.equal(update.mock.callCount(), 1);
  assert.equal(remove.mock.callCount(), 1);

  for (const method of ["GET", "PUT", "DELETE"]) {
    const result = await request("/invalid-id", method, method === "PUT" ? input : undefined);
    assert.equal(result.status, 404);
  }
  assert.equal(find.mock.callCount(), 1);
  assert.equal(update.mock.callCount(), 1);
  assert.equal(remove.mock.callCount(), 1);

  const missingId = new mongoose.Types.ObjectId().toString();
  find.mock.mockImplementation(async () => null);
  assert.equal((await request(`/${missingId}`)).status, 404);

  assert.equal((await request("", "POST", { ...input, age: 17 })).status, 400);
  assert.equal(create.mock.callCount(), 1);
  for (const query of ["page=abc", "page=0", "limit=-1", "limit=1.5", "course=MERN&course=Java"]) {
    assert.equal((await request(`?${query}`)).status, 400);
  }

  create.mock.mockImplementation(async () => { throw new Error("Database unavailable"); });
  const failed = await request("", "POST", input);
  assert.equal(failed.status, 500);
  assert.deepEqual(failed.body, { success: false, message: "Database unavailable" });
});
