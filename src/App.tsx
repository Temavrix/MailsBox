import { useEffect, useState } from "react";
import { onAuthStateChanged, signInWithPopup } from "firebase/auth";
import type { User } from "firebase/auth";
import type { FirebaseError } from "firebase/app";
import Mailbox from "./assets/MailBox.png";
import { auth, googleProvider } from "./firebaseClient";
import { saveUserData } from "./userService";
import Home from "./Home";
import "./App.css";

type Tone = "High" | "Medium" | "Low";

const needsYou: { from: string; subject: string; tag: string; tone: Tone }[] = [
  { from: "Priya Nair", subject: "Contract needs your signature by 5 pm", tag: "High", tone: "High" },
  { from: "City Clinic", subject: "Your appointment moved to Thursday, 10:30", tag: "Medium", tone: "Medium" },
  { from: "Arjun Mehta", subject: "Can you review the Q4 numbers before the call?", tag: "Medium", tone: "Medium" },
];

const canWait: { from: string; subject: string; tag: string; tone: Tone }[] = [
  { from: "Weekly Digest", subject: "12 newsletters grouped into one summary", tag: "Low", tone: "Low" },
  { from: "Shop updates", subject: "Your order has shipped", tag: "Low", tone: "Low" },
];

const features = [
  {
    title: "Priority ranking",
    body: "Every message is scored by who sent it, what it asks of you, and when it is due. The ones that need you sit at the top.",
  },
  {
    title: "Newsletters grouped",
    body: "Promotions, digests and notifications collect into a single summary, so they stop interrupting real conversations.",
  },
  {
    title: "Deadlines surfaced",
    body: "MailBox pulls dates and requests out of long threads and shows them next to the message, before they slip past.",
  },
  {
    title: "You stay in control",
    body: "Move any message up or down and MailBox learns from it. Nothing is deleted or sent without you.",
  },
];

const steps = [
  { title: "Sign in with Google", body: "One click. No new password to remember." },
  { title: "MailBox sorts your inbox", body: "Messages are ranked into what needs you now, today, or later." },
  { title: "Work from the top down", body: "Clear the short list, then close the tab. The rest can wait." },
];

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);

      if (currentUser) {
        saveUserData(currentUser).catch((err) => {
          console.error("Failed to save user data:", err);
          setError("Could not save your account information.");
        });
      } else {
        setError("");
      }
    });

    return () => unsubscribe();
  }, []);

  const handleGoogleLogin = async () => {
    if (signingIn) return;
    setError("");
    setSigningIn(true);

    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = (err as FirebaseError).code;
      if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
        // The person closed the window on purpose, so there is nothing to report.
      } else if (code === "auth/popup-blocked") {
        setError("Your browser blocked the sign-in window. Allow pop-ups for this site and try again.");
      } else {
        console.error(err);
        setError("Google sign-in failed. Please try again.");
      }
    } finally {
      setSigningIn(false);
    }
  };

  if (loading) {
    return (
      <div className="landing landing-center">
        <p className="muted">Loading…</p>
      </div>
    );
  }

  if (user) {
    return (
      <>
        <Home user={user} />
        {error && <p role="alert">{error}</p>}
      </>
    );
  }

  const label = signingIn ? "Opening Google…" : "Continue with Google";

  return (
    <div className="landing">
      <header className="nav">
        <a className="brand" href="#top" aria-label="MailBox home">
          <img src={Mailbox} alt="" width="24" height="24" />
          <span>MailsBox</span>
        </a>
        <nav className="nav-links" aria-label="Main">
          <a href="#features">Features</a>
          <a href="#how-it-works">How it works</a>
        </nav>
        <div className="nav-actions">
          <button className="btn btn-ghost" onClick={handleGoogleLogin} disabled={signingIn}>
            Log in
          </button>
          <button className="btn btn-light" onClick={handleGoogleLogin} disabled={signingIn}>
            Sign up
          </button>
        </div>
      </header>

      <main id="top">
        <section className="hero">
          <p className="badge">Currently In Preview</p>
          <h1>The inbox that puts what matters first</h1>
          <br/>
          <p className="hero-sub">
            MailBox reads your email, ranks it by what needs you, and quiets the rest. Spend your
            morning on replies that matter, not on sorting.
          </p>
          <div className="hero-actions">
            <button className="btn btn-light btn-lg" onClick={handleGoogleLogin} disabled={signingIn}>
              {label}
            </button>
            <a className="btn btn-ghost btn-lg" href="#how-it-works">
              See how it works
            </a>
          </div>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}

          <div className="mock" aria-label="Preview of a MailBox inbox sorted by priority">
            <div className="mock-bar">
              <span>Inbox</span>
              <span className="muted">Sorted by priority</span>
            </div>
            <p className="mock-group">Needs you · 3</p>
            <ul className="mock-list">
              {needsYou.map((m, i) => (
                <li className="mock-row" key={m.subject} style={{ ["--i" as string]: i }}>
                  <span className={`dot dot-${m.tone}`} aria-hidden="true" />
                  <span className="mock-from">{m.from}</span>
                  <span className="mock-subject">{m.subject}</span>
                  <span className={`tag tag-${m.tone}`}>{m.tag}</span>
                </li>
              ))}
            </ul>
            <p className="mock-group">Can wait · 2</p>
            <ul className="mock-list">
              {canWait.map((m, i) => (
                <li className="mock-row" key={m.subject} style={{ ["--i" as string]: i + 3 }}>
                  <span className={`dot dot-${m.tone}`} aria-hidden="true" />
                  <span className="mock-from">{m.from}</span>
                  <span className="mock-subject">{m.subject}</span>
                  <span className={`tag tag-${m.tone}`}>{m.tag}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="section" id="features">
          <h2>Less sorting. More replying.</h2>
          <p className="section-sub">
            Built for people whose inbox decides how their day goes.
          </p>
          <div className="features">
            {features.map((f) => (
              <article className="feature" key={f.title}>
                <h3>{f.title}</h3>
                <p>{f.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="section" id="how-it-works">
          <h2>Set up in under a minute</h2>
          <ol className="steps">
            {steps.map((s) => (
              <li key={s.title}>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="section final">
          <h2>Open your inbox to a short list</h2>
          <button className="btn btn-light btn-lg" onClick={handleGoogleLogin} disabled={signingIn}>
            {label}
          </button>
        </section>
      </main>

      <footer className="footer">
        <span>© Temavrix 2026. All rights reserved.</span>
        <a href="https://github.com/Temavrix/MailsBox" target="_blank" rel="noreferrer">
          GitHub
        </a>
      </footer>
    </div>
  );
}

export default App;