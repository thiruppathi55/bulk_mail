import { useState, useEffect } from "react";


const API = "http://localhost:5000";

function App() {
  const [recipients, setRecipients] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null); // { type: "ok" | "fail" | "demo", text }
  const [sending, setSending] = useState(false);
  const [history, setHistory] = useState([]);

  // Load email history from the backend (if it is running)
  async function loadHistory() {
    try {
      const res = await fetch(API + "/api/history");
      const data = await res.json();
      if (data.success) setHistory(data.history);
    } catch (err) {
      // Backend is off - history simply stays empty
    }
  }
  useEffect(() => { loadHistory(); }, []);

  function getEmailList() {
    // Recipients can be separated by commas, spaces or new lines
    return recipients.split(/[\s,]+/).map((e) => e.trim()).filter(Boolean);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const emails = getEmailList();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const newErrors = {};
    if (emails.length === 0) newErrors.recipients = "Enter at least one recipient email.";
    else if (!emails.every((em) => emailPattern.test(em)))
      newErrors.recipients = "One or more email addresses look invalid. Please check.";
    if (!subject.trim()) newErrors.subject = "Subject is required.";
    if (!body.trim()) newErrors.body = "Message body is required.";
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setSending(true); setMessage(null);
    try {
      const res = await fetch(API + "/api/send-bulk-mail", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipients: emails, subject, body })
      });
      const data = await res.json();
      if (data.success) {
        setMessage({ type: data.demo ? "demo" : "ok", text: data.message });
        setRecipients(""); setSubject(""); setBody("");
        loadHistory();
      } else {
        setMessage({ type: "fail", text: data.message || "Sending failed. Please try again." });
      }
    } catch (err) {
      // Demo fallback: backend server is not running
      setMessage({
        type: "demo",
        text: "Demo mode: backend server is not running, so no email was sent. " +
              "Start it with 'npm install' and 'npm start', then try again. " +
              "Your form validation is working correctly."
      });
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="wrap">
      <h1>Bulk Mail App</h1>
      <p className="sub">Send one email to many recipients at the same time.</p>

      <div className="card">
        <form onSubmit={handleSubmit} noValidate>
          <label>Recipients (one email per line, or separated by commas)
            <textarea rows="4" value={recipients} placeholder={"friend1@example.com\nfriend2@example.com"}
                      onChange={(e) => setRecipients(e.target.value)} />
          </label>
          <p className="error">{errors.recipients || ""}</p>

          <label>Subject
            <input value={subject} placeholder="Enter email subject"
                   onChange={(e) => setSubject(e.target.value)} />
          </label>
          <p className="error">{errors.subject || ""}</p>

          <label>Message
            <textarea rows="6" value={body} placeholder="Write your message here..."
                      onChange={(e) => setBody(e.target.value)} />
          </label>
          <p className="error">{errors.body || ""}</p>

          <button className="send" type="submit" disabled={sending}>
            {sending ? "Sending..." : "Send Bulk Mail"}
          </button>
          {message && <p className={"msg " + message.type}>{message.text}</p>}
        </form>
      </div>

      <div className="card">
        <button className="refresh" onClick={loadHistory}>Refresh</button>
        <h2>Email History</h2>
        {history.length === 0
          ? <p className="small" style={{ marginTop: 12 }}>No emails sent yet (or backend is not running).</p>
          : history.map((item, i) => (
              <div className="history-item" key={item._id || i}>
                <strong>{item.subject}</strong> <span className="badge">{item.status}</span>
                <p className="small">To: {item.recipients.join(", ")}</p>
                <p className="small">{new Date(item.createdAt).toLocaleString()}</p>
              </div>
            ))}
      </div>
    </div>
  );
}

export default App;
