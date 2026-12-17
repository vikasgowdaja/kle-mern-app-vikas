import { useEffect, useRef, useState } from 'react'
import { studentRequest } from './api'
import './App.css'

const emptyForm = { name: '', email: '', age: '', course: '' }
const pageSize = 5

function App() {
  const [query, setQuery] = useState({ page: 1, course: '', sort: 'name' })
  const [courseFilter, setCourseFilter] = useState('')
  const [revision, setRevision] = useState(0)
  const [list, setList] = useState({ data: [], total: 0, key: '', error: '' })
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [deleteId, setDeleteId] = useState(null)
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')
  const nameInput = useRef(null)
  const requestKey = JSON.stringify([query, revision])
  const loading = list.key !== requestKey
  const pages = Math.max(1, Math.ceil(list.total / pageSize))

  useEffect(() => {
    const controller = new AbortController()
    const params = new URLSearchParams({
      page: String(query.page),
      limit: String(pageSize),
      sort: query.sort,
    })
    if (query.course) params.set('course', query.course)

    studentRequest(`?${params}`, { signal: controller.signal })
      .then((result) => {
        if (controller.signal.aborted) return
        const lastPage = Math.max(1, Math.ceil(result.total / pageSize))
        if (query.page > lastPage) {
          setQuery((current) => ({ ...current, page: lastPage }))
          return
        }
        setList({ data: result.data, total: result.total, key: requestKey, error: '' })
      })
      .catch((error) => {
        if (controller.signal.aborted) return
        setList({ data: [], total: 0, key: requestKey, error: error.message })
      })

    return () => controller.abort()
  }, [query, requestKey])

  function resetForm() {
    setForm(emptyForm)
    setEditingId(null)
    setFormError('')
  }

  function editStudent(student) {
    setForm({
      name: student.name ?? '',
      email: student.email ?? '',
      age: student.age ?? '',
      course: student.course ?? '',
    })
    setEditingId(student.id)
    setFormError('')
    setNotice('')
    nameInput.current.focus()
    nameInput.current.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  async function saveStudent(event) {
    event.preventDefault()
    const student = {
      name: form.name.trim(),
      email: form.email.trim(),
      age: Number(form.age),
      course: form.course.trim(),
    }
    if (student.name.length < 3 || !student.course) {
      setFormError('Enter a name with at least 3 characters and a nonempty course.')
      return
    }

    setBusy(true)
    setFormError('')
    setNotice('')
    setActionError('')
    try {
      await studentRequest(editingId ? `/${editingId}` : '', {
        method: editingId ? 'PUT' : 'POST',
        body: JSON.stringify(student),
      })
      setNotice(editingId ? 'Student updated successfully.' : 'Student added successfully.')
      resetForm()
      setRevision((value) => value + 1)
    } catch (error) {
      setFormError(error.message)
    } finally {
      setBusy(false)
    }
  }

  async function deleteStudent(student) {
    setBusy(true)
    setActionError('')
    setNotice('')
    try {
      await studentRequest(`/${student.id}`, { method: 'DELETE' })
      if (editingId === student.id) resetForm()
      setDeleteId(null)
      setNotice(`${student.name} was deleted.`)
      setRevision((value) => value + 1)
    } catch (error) {
      setActionError(error.message)
    } finally {
      setBusy(false)
    }
  }

  function filterStudents(event) {
    event.preventDefault()
    setQuery({ ...query, course: courseFilter.trim(), page: 1 })
    setDeleteId(null)
  }

  return (
    <div className="workspace">
      <aside className="sidebar">
        <a className="brand" href="/" aria-label="Campus home">
          <span className="brand-mark" aria-hidden="true">c.</span>
          <span>campus<span className="brand-dot">.</span></span>
        </a>
        <div className="workspace-label">YOUR WORKSPACE</div>
        <a className="nav-item" href="#students" aria-current="page">
          <span className="nav-icon" aria-hidden="true">S</span>
          Students
          <span className="nav-arrow" aria-hidden="true">&rsaquo;</span>
        </a>
        <div className="sidebar-note">
          <span className="note-symbol" aria-hidden="true">+</span>
          <h2>Less admin.<br />More possibilities.</h2>
          <p>One place to keep your student community organized.</p>
        </div>
        <div className="sidebar-footer">STUDENT MANAGEMENT SYSTEM</div>
      </aside>

      <main id="students" className="main-content">
        <header className="topbar">
          <span>Workspace <span className="breadcrumb-divider">/</span> <strong>Students</strong></span>
          <span className="workspace-badge">Student workspace</span>
        </header>

        <div className="page-content">
          <header className="page-heading">
            <div>
              <p className="eyebrow">YOUR COMMUNITY, CONNECTED</p>
              <h1>Student directory<span>.</span></h1>
              <p className="page-description">A little organization. A lot of potential. Manage every student here.</p>
            </div>
            <a className="button primary add-shortcut" href="#student-form" onClick={() => {
              if (!busy) {
                resetForm()
                nameInput.current.focus()
              }
            }}>+ Add student</a>
          </header>

          <section className="summary-card" aria-label="Directory summary">
            <div className="summary-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                <circle cx="9" cy="8" r="3" /><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 4v2" />
              </svg>
            </div>
            <div>
              <p className="summary-label">{query.course ? 'Students in filtered course' : 'Total students'}</p>
              <strong className="summary-number">{loading || list.error ? '--' : list.total}</strong>
            </div>
            <div className="summary-detail">
              <span className="small-tag">THE BIGGER PICTURE</span>
              <p>Every student. One directory.</p>
            </div>
          </section>

          {notice && <div className="message success" role="status">{notice}</div>}
          {actionError && <div className="message error" role="alert">{actionError}</div>}

          <div className="content-grid">
            <section className="panel directory-panel" aria-labelledby="directory-title">
              <div className="panel-heading">
                <div>
                  <h2 id="directory-title">All students</h2>
                  <p>Your student records, without the paperwork.</p>
                </div>
                <button className="text-button" disabled={loading || busy} onClick={() => setRevision((value) => value + 1)}>Refresh</button>
              </div>

              <div className="toolbar">
                <form className="filter-form" onSubmit={filterStudents}>
                  <label className="sr-only" htmlFor="course-filter">Filter by exact course</label>
                  <input id="course-filter" placeholder="Filter by exact course..." value={courseFilter} onChange={(event) => setCourseFilter(event.target.value)} disabled={busy} />
                  <button className="button secondary" disabled={busy}>Filter</button>
                  {query.course && <button className="text-button" type="button" disabled={busy} onClick={() => {
                    setCourseFilter('')
                    setQuery({ ...query, course: '', page: 1 })
                  }}>Clear</button>}
                </form>
                <label className="sort-control">
                  <span className="sr-only">Sort students</span>
                  <select value={query.sort} disabled={busy} onChange={(event) => setQuery({ ...query, sort: event.target.value, page: 1 })}>
                    <option value="name">Name: A to Z</option>
                    <option value="age">Age: youngest first</option>
                    <option value="-age">Age: oldest first</option>
                  </select>
                </label>
              </div>

              <div className="table-container" aria-busy={loading}>
                <table>
                  <thead><tr><th scope="col">Student</th><th scope="col">Course</th><th scope="col">Age</th><th scope="col" className="actions-heading">Actions</th></tr></thead>
                  <tbody>
                    {loading ? (
                      <tr><td colSpan="4"><div className="empty-state" role="status"><span className="loading-dot" />Loading your students...</div></td></tr>
                    ) : list.error ? (
                      <tr><td colSpan="4"><div className="empty-state"><h3>Couldn't load students</h3><p role="alert">{list.error}</p><button className="button secondary" onClick={() => setRevision((value) => value + 1)}>Try again</button></div></td></tr>
                    ) : list.data.length === 0 ? (
                      <tr><td colSpan="4"><div className="empty-state"><span className="empty-symbol" aria-hidden="true">+</span><h3>{query.course ? 'No matching students' : 'Your directory starts here'}</h3><p>{query.course ? 'Try another course or clear the filter.' : 'Add your first student using the form. Their details will appear here.'}</p></div></td></tr>
                    ) : list.data.map((student) => (
                      <tr key={student.id}>
                        <td><div className="student-identity"><span className="avatar" aria-hidden="true">{student.name?.trim().charAt(0).toUpperCase() || '?'}</span><div><span className="student-name">{student.name}</span><span className="student-email">{student.email}</span></div></div></td>
                        <td><span className="course-tag">{student.course}</span></td>
                        <td className="age-cell">{student.age}</td>
                        <td><div className="row-actions">
                          {deleteId === student.id ? (
                            <>
                              <span className="delete-prompt">Delete?</span>
                              <button className="text-button danger" disabled={busy} onClick={() => deleteStudent(student)}>Confirm</button>
                              <button className="text-button" disabled={busy} onClick={() => setDeleteId(null)}>Cancel</button>
                            </>
                          ) : (
                            <>
                              <button className="text-button" disabled={busy} onClick={() => editStudent(student)} aria-label={`Edit ${student.name}`}>Edit</button>
                              <button className="text-button danger" disabled={busy} onClick={() => setDeleteId(student.id)} aria-label={`Delete ${student.name}`}>Delete</button>
                            </>
                          )}
                        </div></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <footer className="table-footer">
                <span>{loading ? 'Loading...' : list.error ? 'Directory unavailable' : list.total === 0 ? '0 students' : `Showing ${(query.page - 1) * pageSize + 1}-${Math.min(query.page * pageSize, list.total)} of ${list.total}`}</span>
                <div className="pagination">
                  <button className="page-button" aria-label="Previous page" disabled={loading || busy || !!list.error || query.page <= 1} onClick={() => setQuery({ ...query, page: query.page - 1 })}>&lsaquo;</button>
                  <span>Page {query.page} of {loading || list.error ? '--' : pages}</span>
                  <button className="page-button" aria-label="Next page" disabled={loading || busy || !!list.error || query.page >= pages} onClick={() => setQuery({ ...query, page: query.page + 1 })}>&rsaquo;</button>
                </div>
              </footer>
            </section>

            <section className="panel form-panel" id="student-form" aria-labelledby="form-title">
              <div className="form-header">
                <span className="form-icon" aria-hidden="true">{editingId ? '/' : '+'}</span>
                <h2 id="form-title">{editingId ? 'Edit student' : 'Add a student'}</h2>
                <p>{editingId ? 'Update their details below.' : 'Make room for someone new.'}</p>
              </div>
              <form className="student-form" onSubmit={saveStudent}>
                <fieldset disabled={busy}>
                  <label htmlFor="student-name">Full name <span>*</span></label>
                  <input ref={nameInput} id="student-name" autoComplete="name" required minLength={3} placeholder="Enter full name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
                  <label htmlFor="student-email">Email address <span>*</span></label>
                  <input id="student-email" type="email" autoComplete="email" required placeholder="student@example.com" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
                  <div className="form-row">
                    <div><label htmlFor="student-age">Age <span>*</span></label><input id="student-age" type="number" min="18" step="1" required placeholder="18+" value={form.age} onChange={(event) => setForm({ ...form, age: event.target.value })} /></div>
                    <div><label htmlFor="student-course">Course <span>*</span></label><input id="student-course" required placeholder="e.g. MERN" value={form.course} onChange={(event) => setForm({ ...form, course: event.target.value })} /></div>
                  </div>
                  {formError && <p className="form-error" role="alert">{formError}</p>}
                  <button className="button primary submit-button" type="submit">{busy ? 'Saving changes...' : editingId ? 'Save changes' : '+ Add student'}</button>
                  {editingId && <button className="text-button cancel-edit" type="button" onClick={resetForm}>Cancel editing</button>}
                </fieldset>
                <p className="form-footnote">All fields are required. Students must be 18 or older.</p>
              </form>
            </section>
          </div>

          <footer className="page-footer"><span>Built for a better student experience.</span><span>Campus / Student directory</span></footer>
        </div>
      </main>
    </div>
  )
}

export default App
