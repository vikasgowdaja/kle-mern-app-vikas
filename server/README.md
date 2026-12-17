# Student API

Run `npm install`, then `npm run dev` from this folder. Configure `PORT` and
`MONGODB_URI` in your local `.env`, including the database name in the MongoDB URL.
The HTTP server starts only after MongoDB connects.

Students are stored in MongoDB's `students` collection. There are no seeded
students or automatic inserts at startup. An empty database returns an empty list;
MongoDB creates the database/collection when you first save a student.

## Endpoints

Base path: `/api/v1/students`

| Method | Path | Action |
| --- | --- | --- |
| GET | `/` | List students |
| GET | `/:id` | Get a student |
| POST | `/` | Create a student |
| PUT | `/:id` | Update a student's fields |
| DELETE | `/:id` | Delete a student |

POST and PUT require a JSON body containing `name` (at least 3 characters),
`email` (valid email), `age` (integer, at least 18), and `course` (nonempty string).
Supply your own student data using Postman or your frontend.

Use the MongoDB-generated `id` returned by POST for subsequent requests. Unknown
or malformed IDs return 404. Responses retain the `success` and `data` fields.
PUT requires all four fields.

GET supports `page` (default 1), `limit` (default 5), case-insensitive exact
`course` filtering, and `sort=name`, `sort=age`, or `sort=-age`. Its response is
`{ success, page, limit, total, data }`.

Run `npm test` for tests that mock database operations without touching Atlas.
