import { useEffect, useMemo, useState } from "react";
import type { User } from "firebase/auth";
import { signOut } from "firebase/auth";
import Mailbox from "./assets/MailBox.png";
import { auth } from "./firebaseClient";
import { connectGmail, getEmails } from "./gmailService";
import "./Home.css";

interface HomeProps {
  user: User;
}

interface Email {
  id: string;
  from: string;
  subject: string;
  body: string;
  snippet: string;
  priority: string;
  confidence: number | null;
}

type Tone = "urgent" | "today" | "later";
type Filter = "all" | Tone;

// Same three tones the landing page uses, mapped from the backend's priority label.
const toneOf = (priority: string): Tone => {
  switch ((priority || "").toLowerCase()) {
    case "high":
      return "urgent";
    case "normal":
    case "medium":
      return "today";
    default:
      return "later";
  }
};

const groups: { tone: Tone; label: string }[] = [
  { tone: "urgent", label: "Needs you" },
  { tone: "today", label: "Today" },
  { tone: "later", label: "Can wait" },
];

const filters: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "urgent", label: "High" },
  { key: "today", label: "Normal" },
  { key: "later", label: "Low" },
];


const senderName = (from: string) => {
  const name = from.replace(/<.*>/, "").replace(/"/g, "").trim();
  return name || from;
};

const confidenceLabel = (value: number | null) => {
  if (value === null || Number.isNaN(value)) return "";
  const pct = value <= 1 ? value * 100 : value;
  return `${Math.round(pct)}%`;
};

function Home({ user }: HomeProps) {
  const [emails, setEmails] = useState<Email[]>([]);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState("");
  const [gmailConnected, setGmailConnected] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const [viewBody, setviewBody] = useState(false);
  const [emailBody, setEmailBody] = useState("");
  const [emailSubject, setEmailSubject] = useState("");

  const fetchEmails = async () => {
    try {
      setLoading(true);
      setError("");
      const data: Email[] = await getEmails();
      setEmails(data);
      setGmailConnected(true);
    } catch (err) {
      setGmailConnected(false);
      setError("Gmail is not connected. Please connect your account.");
    } finally {
      setLoading(false);
    }
  };

  const handleConnectGmail = async () => {
    try {
      setConnecting(true);
      setError("");
      await connectGmail();
    } catch (err) {
      setError("Unable to connect Gmail.");
      setConnecting(false);
    }
  };

  useEffect(() => {
    fetchEmails();
  }, []);

  const tagged = useMemo(
    () => emails.map((email) => ({ ...email, tone: toneOf(email.priority) })),
    [emails]
  );

  const counts = useMemo(
    () => ({
      all: tagged.length,
      urgent: tagged.filter((e) => e.tone === "urgent").length,
      today: tagged.filter((e) => e.tone === "today").length,
      later: tagged.filter((e) => e.tone === "later").length,
    }),
    [tagged]
  );

  const visibleGroups = groups
    .filter((g) => filter === "all" || filter === g.tone)
    .map((g) => ({ ...g, items: tagged.filter((e) => e.tone === g.tone) }))
    .filter((g) => g.items.length > 0);

  const firstName = user.displayName?.split(" ")[0] || "there";
  const initial = (user.displayName || user.email || "?").charAt(0).toUpperCase();
  const showSkeleton = loading && emails.length === 0;
  const showConnect = !gmailConnected && !loading;

  let rowIndex = 0;

  return (
    <div className="home">
      <header className="home-nav">
        <div className="home-brand">
          <img src={Mailbox} alt="" width="24" height="24" />
          <span>MailsBox</span>
        </div>

        <div className="home-nav-right">
          <div className="home-user">
            <span className="home-avatar" aria-hidden="true">
              {user.photoURL ? (
                <img src={user.photoURL} alt="" referrerPolicy="no-referrer" />
              ) : (
                initial
              )}
            </span>
            <span className="home-user-text">
              <span className="home-user-name">{user.displayName || "Signed in"}</span>
              <span className="home-user-email">{user.email}</span>
            </span>
          </div>
          <button className="btn btn-ghost" onClick={() => signOut(auth)}>
            Sign out
          </button>
        </div>
      </header>

      <main className="home-main">
        <section className="home-welcome">
          <h1>Welcome back, {firstName}</h1>
          <p>
            {gmailConnected && emails.length > 0
              ? `${counts.urgent} ${counts.urgent === 1 ? "message needs" : "messages need"} you. The rest can wait.`
              : "Your inbox, ranked by what needs you."}
          </p>
        </section>

        <section className="panel" aria-label="Inbox">
          <div className="panel-bar">
            <div>
              <h2>Inbox</h2>
              <p className="muted">Sorted by priority</p>
            </div>

            {gmailConnected && (
              <div className="panel-actions">
                <span className="status">
                  <span className="status-dot" aria-hidden="true" />
                  Gmail connected
                </span>
                <button className="btn btn-light" onClick={fetchEmails} disabled={loading}>
                  {loading ? "Refreshing…" : "Refresh"}
                </button>
              </div>
            )}
          </div>

          {gmailConnected && (
            <div className="filters" role="group" aria-label="Filter by priority">
              {filters.map((f) => (
                <button key={f.key} className={`chip${filter === f.key ? " is-active" : ""}`} onClick={() => setFilter(f.key)} aria-pressed={filter === f.key}>
                  {f.label}
                  <span className="chip-count">{counts[f.key]}</span>
                </button>
              ))}
            </div>
          )}

          {showSkeleton && (
            <div className="skeleton" aria-busy="true" aria-label="Loading your emails">
              {[0, 1, 2, 3, 4].map((i) => (
                <div className="skeleton-row" key={i} />
              ))}
            </div>
          )}

          {gmailConnected && !showSkeleton && tagged.length === 0 && (
            <div className="state">
              <h3>Your inbox is empty</h3>
              <p>New messages will show up here, ranked by priority.</p>
            </div>
          )}

          {gmailConnected && !showSkeleton && tagged.length > 0 && visibleGroups.length === 0 && (
            <div className="state">
              <h3>No messages in this view</h3>
              <p>Switch the filter to see the rest of your inbox.</p>
            </div>
          )}

          {gmailConnected &&
            !showSkeleton &&
            visibleGroups.map((group) => (
              <div className="group" key={group.tone}>
                <br/>
                <p className="group-label">
                  {group.label} · {group.items.length}
                </p>
                <ul className="rows">
                  {group.items.map((email) => {
                    const i = Math.min(rowIndex++, 12);
                    const conf = confidenceLabel(email.confidence);
                    return (
                      <li className="row" onClick={() => {setviewBody(true); setEmailBody(email.body); setEmailSubject(email.subject);}} key={email.id} style={{ ["--i" as string]: i }} title={email.snippet || undefined}>
                        <span className={`dot dot-${email.tone}`} aria-hidden="true" />
                        <span className="row-from">{senderName(email.from)}</span>
                        <span className="row-subject">{email.subject || "(No subject)"}</span>
                        {conf && <span className="row-conf" title="Model confidence">{conf}</span>}
                        <span className={`tag tag-${email.tone}`}>{email.priority}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}

          {viewBody && (
            <div className="bodyviewer" onClick={() => setviewBody(false)}>
              <div className="email-popup" onClick={(e) => e.stopPropagation()}>
                <div className="email-popup-header">
                  <h2>{emailSubject || "(No subject)"}</h2>

                  <button className="close-popup" onClick={() => setviewBody(false)} aria-label="Close email">
                    &times;
                  </button>
                </div>

                <div className="email-popup-content">
                  {emailBody}
                </div>
              </div>
            </div>
          )}

          {showConnect && (
            <div className="state state-connect">
              <img src={Mailbox} alt="" width="40" height="40" />
              <h3>Connect your Gmail</h3>
              <p>
                MailsBox reads your inbox, ranks each message by priority, and shows the ones that need you first.
              </p>
              <button className="btn btn-light btn-lg" onClick={handleConnectGmail} disabled={connecting}>
                {connecting ? "Connecting…" : "Connect Gmail"}
              </button>
            </div>
          )}

          {error && (
            <p className="home-error" role="alert">
              {error}
            </p>
          )}
        </section>
      </main>
    </div>
  );
}

export default Home;