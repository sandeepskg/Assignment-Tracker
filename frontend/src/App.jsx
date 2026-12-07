import { useEffect, useMemo, useState } from "react";

const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

const emptyForm = {
  title: "",
  subject: "",
  description: "",
  deadline: "",
  status: "Pending"
};

export default function App() {
  const [assignments, setAssignments] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [filter, setFilter] = useState("All");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const loadAssignments = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/api/assignments`);
      if (!response.ok) throw new Error("Could not load assignments");
      setAssignments(await response.json());
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAssignments();
  }, []);

  const counts = useMemo(() => ({
    all: assignments.length,
    pending: assignments.filter((item) => item.status === "Pending").length,
    completed: assignments.filter((item) => item.status === "Completed").length
  }), [assignments]);

  const visibleAssignments = assignments.filter(
    (item) => filter === "All" || item.status === filter
  );

  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      const response = await fetch(
        editingId
          ? `${API_URL}/api/assignments/${editingId}`
          : `${API_URL}/api/assignments`,
        {
          method: editingId ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form)
        }
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not save assignment");
      setForm(emptyForm);
      setEditingId(null);
      await loadAssignments();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const startEdit = (assignment) => {
    setEditingId(assignment._id);
    setForm({
      title: assignment.title,
      subject: assignment.subject,
      description: assignment.description || "",
      deadline: assignment.deadline.slice(0, 16),
      status: assignment.status
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const deleteAssignment = async (id) => {
    if (!window.confirm("Delete this assignment?")) return;
    try {
      const response = await fetch(`${API_URL}/api/assignments/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Could not delete assignment");
      await loadAssignments();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const toggleStatus = async (assignment) => {
    try {
      const response = await fetch(`${API_URL}/api/assignments/${assignment._id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: assignment.status === "Pending" ? "Completed" : "Pending"
        })
      });
      if (!response.ok) throw new Error("Could not update status");
      await loadAssignments();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const formatDeadline = (deadline) =>
    new Intl.DateTimeFormat("en", {
      dateStyle: "medium",
      timeStyle: "short"
    }).format(new Date(deadline));

  return (
    <div className="app-shell">
      <aside>
        <div className="brand">
          <span className="brand-mark">A</span>
          <span>Assignly</span>
        </div>
        <nav>
          {["All", "Pending", "Completed"].map((item) => (
            <button
              className={filter === item ? "nav-item active" : "nav-item"}
              key={item}
              onClick={() => setFilter(item)}
              type="button"
            >
              <span>{item}</span>
              <strong>
                {item === "All" ? counts.all : item === "Pending" ? counts.pending : counts.completed}
              </strong>
            </button>
          ))}
        </nav>
      </aside>

      <main>
        <header>
          <div>
            <p className="eyebrow">STUDENT DASHBOARD</p>
            <h1>Assignment Tracker</h1>
          </div>
          <button className="primary top-action" onClick={() => document.querySelector("#assignment-form").scrollIntoView({ behavior: "smooth" })}>
            + New assignment
          </button>
        </header>

        {error && <div className="alert">{error}</div>}

        <section className="stats">
          <article><span>Total assignments</span><strong>{counts.all}</strong></article>
          <article><span>Pending</span><strong>{counts.pending}</strong></article>
          <article><span>Completed</span><strong>{counts.completed}</strong></article>
        </section>

        <section className="content-grid">
          <form id="assignment-form" onSubmit={handleSubmit}>
            <h2>{editingId ? "Edit assignment" : "Add assignment"}</h2>
            <label>
              Title
              <input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} required maxLength={120} placeholder="e.g. Biology lab report" />
            </label>
            <label>
              Subject
              <input value={form.subject} onChange={(event) => setForm({ ...form, subject: event.target.value })} required maxLength={80} placeholder="e.g. Biology" />
            </label>
            <label>
              Deadline
              <input type="datetime-local" value={form.deadline} onChange={(event) => setForm({ ...form, deadline: event.target.value })} required />
            </label>
            <label>
              Status
              <select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
                <option>Pending</option>
                <option>Completed</option>
              </select>
            </label>
            <label>
              Description
              <textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} maxLength={1000} rows={4} placeholder="Optional notes" />
            </label>
            <div className="form-actions">
              {editingId && <button type="button" className="secondary" onClick={() => { setEditingId(null); setForm(emptyForm); }}>Cancel</button>}
              <button className="primary" type="submit">{editingId ? "Save changes" : "Add assignment"}</button>
            </div>
          </form>

          <section className="assignment-list">
            <div className="list-heading">
              <h2>{filter} assignments</h2>
              <span>{visibleAssignments.length} shown</span>
            </div>
            {loading ? (
              <div className="empty">Loading assignments...</div>
            ) : visibleAssignments.length === 0 ? (
              <div className="empty">No assignments to show.</div>
            ) : visibleAssignments.map((assignment) => (
              <article className="assignment-card" key={assignment._id}>
                <div className={`status-dot ${assignment.status.toLowerCase()}`} />
                <div className="assignment-info">
                  <div className="assignment-title-row">
                    <h3>{assignment.title}</h3>
                    <span className={`badge ${assignment.status.toLowerCase()}`}>{assignment.status}</span>
                  </div>
                  <p className="subject">{assignment.subject}</p>
                  {assignment.description && <p>{assignment.description}</p>}
                  <time>Due {formatDeadline(assignment.deadline)}</time>
                </div>
                <div className="card-actions">
                  <button type="button" onClick={() => toggleStatus(assignment)}>{assignment.status === "Pending" ? "Mark complete" : "Mark pending"}</button>
                  <button type="button" onClick={() => startEdit(assignment)}>Edit</button>
                  <button type="button" className="delete" onClick={() => deleteAssignment(assignment._id)}>Delete</button>
                </div>
              </article>
            ))}
          </section>
        </section>
      </main>
    </div>
  );
}
