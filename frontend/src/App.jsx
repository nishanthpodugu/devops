import { useCallback, useEffect, useState } from 'react';

const API = '/api/tasks';

async function request(url, options) {
  const response = await fetch(url, options);
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || `Request failed (${response.status})`);
  return payload;
}

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadTasks = useCallback(async () => {
    try {
      setError('');
      setTasks(await request(API));
    } catch (err) {
      setError(err.message || 'Cannot reach the server. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadTasks(); }, [loadTasks]);

  async function addTask(event) {
    event.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) return;
    try {
      setSaving(true);
      setError('');
      const created = await request(API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: cleanTitle })
      });
      setTasks((current) => [created, ...current]);
      setTitle('');
    } catch (err) {
      setError(err.message || 'Could not add the task.');
    } finally {
      setSaving(false);
    }
  }

  async function toggleTask(task) {
    try {
      setError('');
      const updated = await request(`${API}/${task.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: !task.completed })
      });
      setTasks((current) => current.map((item) => item.id === updated.id ? updated : item));
    } catch (err) { setError(err.message || 'Could not update the task.'); }
  }

  async function deleteTask(id) {
    try {
      setError('');
      await request(`${API}/${id}`, { method: 'DELETE' });
      setTasks((current) => current.filter((task) => task.id !== id));
    } catch (err) { setError(err.message || 'Could not delete the task.'); }
  }

  const completedCount = tasks.filter((task) => task.completed).length;

  return (
    <main className="page">
      <section className="app-card" aria-labelledby="app-title">
        <div className="eyebrow"><span className="status-dot" /> AWS • DOCKER • JENKINS</div>
        <header className="header">
          <div>
            <p className="kicker">YOUR DAILY WORKSPACE</p>
            <h1 id="app-title">CloudTask<span>.</span></h1>
            <p className="subtitle">Keep your next move clear.</p>
          </div>
          <div className="counter">
            <strong>{completedCount}/{tasks.length}</strong>
            <span>completed</span>
          </div>
        </header>

        <form className="task-form" onSubmit={addTask}>
          <label className="sr-only" htmlFor="task-title">New task</label>
          <input id="task-title" value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="What needs to get done?" maxLength={255} autoComplete="off" />
          <button type="submit" disabled={saving || !title.trim()}>
            {saving ? 'Adding…' : 'Add task'}
          </button>
        </form>

        {error && <div className="error" role="alert">{error}</div>}
        <div className="list-heading">
          <h2>Tasks</h2><span>{tasks.length === 1 ? '1 item' : `${tasks.length} items`}</span>
        </div>

        {loading ? <p className="empty-state">Loading your tasks…</p> :
          tasks.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">✓</div>
              <strong>Nothing on your list yet</strong>
              <p>Add a task above to get started.</p>
            </div>
          ) : (
            <ul className="task-list">
              {tasks.map((task) => (
                <li className="task-row" key={task.id}>
                  <label className="task-label">
                    <input type="checkbox" checked={Boolean(task.completed)}
                      onChange={() => toggleTask(task)}
                      aria-label={`Mark ${task.title} ${task.completed ? 'incomplete' : 'complete'}`} />
                    <span className={task.completed ? 'task-title completed' : 'task-title'}>
                      {task.title}
                    </span>
                  </label>
                  <button className="delete-button" type="button" onClick={() => deleteTask(task.id)}>
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          )}

        <footer className="footer">
          <span>Persisted in Amazon RDS</span>
          <span>Built for continuous delivery</span>
        </footer>
      </section>
    </main>
  );
}
