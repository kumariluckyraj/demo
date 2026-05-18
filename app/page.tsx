
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LandingPage() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [scrollY, setScrollY] = useState(0);
  const heroRef = useRef<HTMLDivElement>(null);
  const [user, setUser] = useState<{ email?: string } | null>(null);
  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
    });
  }, []);

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    setUser(null);
  };
  useEffect(() => {
    setMounted(true);
    const handleMouse = (e: MouseEvent) => {
      setMousePos({ x: e.clientX, y: e.clientY });
    };
    const handleScroll = () => setScrollY(window.scrollY);
    window.addEventListener("mousemove", handleMouse);
    window.addEventListener("scroll", handleScroll);
    return () => {
      window.removeEventListener("mousemove", handleMouse);
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  const parallaxX = mounted ? (mousePos.x / window.innerWidth - 0.5) * 20 : 0;
  const parallaxY = mounted ? (mousePos.y / window.innerHeight - 0.5) * 20 : 0;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;1,9..40,300&family=Space+Mono:wght@400;700&display=swap');

        * { margin: 0; padding: 0; box-sizing: border-box; }

        :root {
          --ink: #0a0a0a;
          --paper: #f5f0e8;
          --accent: #e84c3d;
          --accent2: #2563eb;
          --muted: #8a8070;
          --card: #ffffff;
        }

        body {
          background: var(--paper);
          color: var(--ink);
          font-family: 'DM Sans', sans-serif;
          overflow-x: hidden;
          cursor: none;
        }

        .cursor {
          position: fixed;
          width: 12px;
          height: 12px;
          background: var(--accent);
          border-radius: 50%;
          pointer-events: none;
          z-index: 9999;
          transform: translate(-50%, -50%);
          transition: transform 0.1s ease;
          mix-blend-mode: multiply;
        }

        .cursor-ring {
          position: fixed;
          width: 40px;
          height: 40px;
          border: 1.5px solid var(--ink);
          border-radius: 50%;
          pointer-events: none;
          z-index: 9998;
          transform: translate(-50%, -50%);
          transition: all 0.15s ease;
        }

        nav {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          z-index: 100;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 24px 48px;
          mix-blend-mode: multiply;
        }

        .nav-logo {
          font-family: 'Bebas Neue', sans-serif;
          font-size: 28px;
          letter-spacing: 2px;
          color: var(--ink);
          text-decoration: none;
        }

        .nav-links {
          display: flex;
          gap: 32px;
          align-items: center;
        }

        .nav-link {
          font-family: 'Space Mono', monospace;
          font-size: 11px;
          letter-spacing: 1.5px;
          text-transform: uppercase;
          color: var(--muted);
          text-decoration: none;
          transition: color 0.2s;
        }

        .nav-link:hover { color: var(--ink); }

        /* HERO */
        .hero {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          justify-content: center;
          padding: 120px 48px 80px;
          position: relative;
          overflow: hidden;
        }

        .hero-bg-grid {
          position: absolute;
          inset: 0;
          background-image:
            linear-gradient(rgba(10,10,10,0.04) 1px, transparent 1px),
            linear-gradient(90deg, rgba(10,10,10,0.04) 1px, transparent 1px);
          background-size: 60px 60px;
          pointer-events: none;
        }

        .hero-blob {
          position: absolute;
          border-radius: 50%;
          filter: blur(80px);
          pointer-events: none;
          transition: transform 0.3s ease;
        }

        .blob-1 {
          width: 500px;
          height: 500px;
          background: rgba(232, 76, 61, 0.12);
          top: -100px;
          right: -100px;
        }

        .blob-2 {
          width: 400px;
          height: 400px;
          background: rgba(37, 99, 235, 0.08);
          bottom: 0;
          left: -100px;
        }

        .hero-eyebrow {
          font-family: 'Space Mono', monospace;
          font-size: 11px;
          letter-spacing: 3px;
          text-transform: uppercase;
          color: var(--accent);
          margin-bottom: 24px;
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .hero-eyebrow::before {
          content: '';
          display: block;
          width: 32px;
          height: 1px;
          background: var(--accent);
        }

        .hero-title {
          font-family: 'Bebas Neue', sans-serif;
          font-size: clamp(80px, 12vw, 180px);
          line-height: 0.9;
          letter-spacing: -2px;
          color: var(--ink);
          position: relative;
          z-index: 1;
        }

        .hero-title .highlight {
          color: var(--accent);
          display: block;
          position: relative;
        }

        .hero-title .highlight::after {
          content: '';
          position: absolute;
          bottom: 8px;
          left: 0;
          width: 100%;
          height: 6px;
          background: var(--accent);
          opacity: 0.2;
        }

        .hero-sub {
          margin-top: 32px;
          font-size: 18px;
          font-weight: 300;
          color: var(--muted);
          max-width: 480px;
          line-height: 1.7;
          position: relative;
          z-index: 1;
        }

        .hero-sub strong {
          color: var(--ink);
          font-weight: 500;
        }

        .hero-cta-row {
          margin-top: 56px;
          display: flex;
          align-items: center;
          gap: 24px;
          flex-wrap: wrap;
          position: relative;
          z-index: 1;
        }

        .btn-primary {
          background: var(--ink);
          color: var(--paper);
          border: none;
          padding: 20px 48px;
          font-family: 'Space Mono', monospace;
          font-size: 13px;
          letter-spacing: 2px;
          text-transform: uppercase;
          cursor: none;
          position: relative;
          overflow: hidden;
          transition: all 0.3s ease;
          clip-path: polygon(0 0, calc(100% - 16px) 0, 100% 16px, 100% 100%, 16px 100%, 0 calc(100% - 16px));
        }

        .btn-primary::before {
          content: '';
          position: absolute;
          inset: 0;
          background: var(--accent);
          transform: translateX(-100%);
          transition: transform 0.3s ease;
        }

        .btn-primary:hover::before { transform: translateX(0); }

        .btn-primary span { position: relative; z-index: 1; }

        .btn-secondary {
          display: flex;
          align-items: center;
          gap: 8px;
          font-family: 'Space Mono', monospace;
          font-size: 11px;
          letter-spacing: 1.5px;
          text-transform: uppercase;
          color: var(--muted);
          background: none;
          border: none;
          cursor: none;
          transition: color 0.2s;
        }

        .btn-secondary:hover { color: var(--ink); }

        .btn-secondary .arrow {
          width: 32px;
          height: 1px;
          background: currentColor;
          position: relative;
          transition: width 0.3s;
        }

        .btn-secondary:hover .arrow { width: 48px; }

        .btn-secondary .arrow::after {
          content: '';
          position: absolute;
          right: 0;
          top: -3px;
          width: 6px;
          height: 6px;
          border-right: 1px solid currentColor;
          border-top: 1px solid currentColor;
          transform: rotate(45deg);
        }

        /* FLOATING STATS */
        .hero-stats {
          position: absolute;
          right: 48px;
          bottom: 80px;
          display: flex;
          flex-direction: column;
          gap: 16px;
          z-index: 1;
        }

        .stat-card {
          background: white;
          border: 1px solid rgba(10,10,10,0.08);
          padding: 20px 28px;
          position: relative;
          transition: transform 0.3s ease;
        }

        .stat-card:hover { transform: translateY(-4px); }

        .stat-card::before {
          content: '';
          position: absolute;
          left: 0;
          top: 0;
          bottom: 0;
          width: 3px;
          background: var(--accent);
        }

        .stat-number {
          font-family: 'Bebas Neue', sans-serif;
          font-size: 40px;
          line-height: 1;
          color: var(--ink);
        }

        .stat-label {
          font-family: 'Space Mono', monospace;
          font-size: 10px;
          letter-spacing: 1.5px;
          text-transform: uppercase;
          color: var(--muted);
          margin-top: 4px;
        }

        /* MARQUEE */
        .marquee-section {
          background: var(--ink);
          padding: 20px 0;
          overflow: hidden;
          position: relative;
        }

        .marquee-track {
          display: flex;
          gap: 0;
          animation: marquee 20s linear infinite;
          white-space: nowrap;
        }

        .marquee-item {
          font-family: 'Bebas Neue', sans-serif;
          font-size: 18px;
          letter-spacing: 4px;
          color: var(--paper);
          opacity: 0.4;
          padding: 0 40px;
          flex-shrink: 0;
        }

        .marquee-item.accent {
          color: var(--accent);
          opacity: 1;
        }

        @keyframes marquee {
          from { transform: translateX(0); }
          to { transform: translateX(-50%); }
        }

        /* HOW IT WORKS */
        .section {
          padding: 120px 48px;
        }

        .section-label {
          font-family: 'Space Mono', monospace;
          font-size: 10px;
          letter-spacing: 3px;
          text-transform: uppercase;
          color: var(--accent);
          margin-bottom: 16px;
        }

        .section-title {
          font-family: 'Bebas Neue', sans-serif;
          font-size: clamp(48px, 6vw, 80px);
          line-height: 1;
          color: var(--ink);
          margin-bottom: 64px;
        }

        .steps-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
          gap: 2px;
          background: rgba(10,10,10,0.06);
        }

        .step-card {
          background: var(--paper);
          padding: 48px 40px;
          position: relative;
          transition: background 0.3s;
        }

        .step-card:hover { background: white; }

        .step-number {
          font-family: 'Bebas Neue', sans-serif;
          font-size: 80px;
          line-height: 1;
          color: rgba(10,10,10,0.06);
          position: absolute;
          top: 24px;
          right: 32px;
        }

        .step-icon {
          font-size: 32px;
          margin-bottom: 24px;
        }

        .step-title {
          font-family: 'DM Sans', sans-serif;
          font-size: 20px;
          font-weight: 500;
          color: var(--ink);
          margin-bottom: 12px;
        }

        .step-desc {
          font-size: 15px;
          color: var(--muted);
          line-height: 1.7;
          font-weight: 300;
        }

        /* FEATURES */
        .features-section {
          background: var(--ink);
          padding: 120px 48px;
        }

        .features-section .section-label { color: var(--accent); }
        .features-section .section-title { color: var(--paper); }

        .features-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
          gap: 1px;
          background: rgba(255,255,255,0.06);
        }

        .feature-card {
          background: var(--ink);
          padding: 48px 40px;
          border: 1px solid rgba(255,255,255,0.04);
          transition: background 0.3s;
          position: relative;
          overflow: hidden;
        }

        .feature-card::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 2px;
          background: var(--accent);
          transform: scaleX(0);
          transform-origin: left;
          transition: transform 0.4s ease;
        }

        .feature-card:hover { background: rgba(255,255,255,0.03); }
        .feature-card:hover::before { transform: scaleX(1); }

        .feature-icon {
          width: 48px;
          height: 48px;
          background: rgba(232,76,61,0.12);
          border: 1px solid rgba(232,76,61,0.2);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 22px;
          margin-bottom: 28px;
        }

        .feature-title {
          font-family: 'DM Sans', sans-serif;
          font-size: 18px;
          font-weight: 500;
          color: white;
          margin-bottom: 12px;
        }

        .feature-desc {
          font-size: 14px;
          color: rgba(255,255,255,0.4);
          line-height: 1.7;
          font-weight: 300;
        }

        /* CTA SECTION */
        .cta-section {
          padding: 120px 48px;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          position: relative;
          overflow: hidden;
        }

        .cta-section::before {
          content: 'LEARN';
          position: absolute;
          font-family: 'Bebas Neue', sans-serif;
          font-size: 300px;
          color: rgba(10,10,10,0.03);
          pointer-events: none;
          letter-spacing: -8px;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          white-space: nowrap;
        }

        .cta-eyebrow {
          font-family: 'Space Mono', monospace;
          font-size: 10px;
          letter-spacing: 3px;
          text-transform: uppercase;
          color: var(--accent);
          margin-bottom: 24px;
        }

        .cta-title {
          font-family: 'Bebas Neue', sans-serif;
          font-size: clamp(56px, 8vw, 110px);
          line-height: 0.95;
          color: var(--ink);
          margin-bottom: 32px;
          position: relative;
          z-index: 1;
        }

        .cta-sub {
          font-size: 17px;
          color: var(--muted);
          max-width: 440px;
          line-height: 1.7;
          font-weight: 300;
          margin-bottom: 48px;
          position: relative;
          z-index: 1;
        }

        .btn-cta {
          background: var(--accent);
          color: white;
          border: none;
          padding: 24px 64px;
          font-family: 'Space Mono', monospace;
          font-size: 14px;
          letter-spacing: 2px;
          text-transform: uppercase;
          cursor: none;
          position: relative;
          z-index: 1;
          transition: all 0.3s;
          clip-path: polygon(0 0, calc(100% - 20px) 0, 100% 20px, 100% 100%, 20px 100%, 0 calc(100% - 20px));
        }

        .btn-cta:hover {
          background: var(--ink);
          transform: translateY(-2px);
          box-shadow: 0 20px 40px rgba(0,0,0,0.15);
        }

        /* FOOTER */
        footer {
          background: var(--ink);
          padding: 48px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 16px;
        }

        .footer-logo {
          font-family: 'Bebas Neue', sans-serif;
          font-size: 24px;
          letter-spacing: 2px;
          color: var(--paper);
        }

        .footer-copy {
          font-family: 'Space Mono', monospace;
          font-size: 10px;
          letter-spacing: 1.5px;
          text-transform: uppercase;
          color: rgba(255,255,255,0.3);
        }

        /* ANIMATIONS */
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(40px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .fade-up {
          animation: fadeUp 0.8s ease forwards;
        }

        .fade-up-1 { animation-delay: 0.1s; opacity: 0; }
        .fade-up-2 { animation-delay: 0.25s; opacity: 0; }
        .fade-up-3 { animation-delay: 0.4s; opacity: 0; }
        .fade-up-4 { animation-delay: 0.55s; opacity: 0; }

        @media (max-width: 768px) {
          nav { padding: 20px 24px; }
          .hero { padding: 100px 24px 200px; }
          .hero-stats { position: static; margin-top: 48px; flex-direction: row; flex-wrap: wrap; }
          .section { padding: 80px 24px; }
          .features-section { padding: 80px 24px; }
          .cta-section { padding: 80px 24px; }
          footer { padding: 32px 24px; flex-direction: column; gap: 16px; text-align: center; }
        }
      `}</style>


      {mounted && (
        <>
          <div className="cursor" style={{ left: mousePos.x, top: mousePos.y }} />
          <div className="cursor-ring" style={{ left: mousePos.x, top: mousePos.y }} />
        </>
      )}


      <nav>
        <span className="nav-logo">Smaran·AI</span>
        <div className="nav-links">
          <a href="#how" className="nav-link">How it works</a>
          <a href="#features" className="nav-link">Features</a>

          {user ? (
            <>
              <span className="nav-link" style={{ color: "var(--ink)" }}>
                👋 {user.email?.split("@")[0]}
              </span>
              <button
                className="nav-link"
                onClick={handleLogout}
                style={{
                  color: "var(--accent)",
                  fontWeight: 700,
                  background: "none",
                  border: "none",
                  cursor: "none",
                }}
              >
                Sign Out →
              </button>
            </>
          ) : (
            <a href="/login" className="nav-link" style={{ color: "var(--ink)", fontWeight: 700 }}>
              Sign In →
            </a>
          )}
        </div>
      </nav>


      <section className="hero" ref={heroRef}>
        <div className="hero-bg-grid" />


        <div
          className="hero-blob blob-1"
          style={{ transform: `translate(${parallaxX * 0.5}px, ${parallaxY * 0.5}px)` }}
        />
        <div
          className="hero-blob blob-2"
          style={{ transform: `translate(${-parallaxX * 0.3}px, ${-parallaxY * 0.3}px)` }}
        />

        <div className="hero-eyebrow fade-up fade-up-1">
          AI-Powered Study Tool
        </div>

        <h1 className="hero-title fade-up fade-up-2">
          Study
          <span className="highlight">Smarter.</span>
          Score Higher.
        </h1>

        <p className="hero-sub fade-up fade-up-3">
          Upload any PDF textbook and get <strong>instant MCQs</strong> with
          detailed explanations — powered by AI, built for{" "}
          <strong>real learning</strong>.
        </p>

        <div className="hero-cta-row fade-up fade-up-4">
          <button
            className="btn-primary"
            onClick={() => router.push("/mcq")}
          >
            <span>Start Generating →</span>
          </button>

          <button className="btn-secondary" onClick={() => {
            document.getElementById("how")?.scrollIntoView({ behavior: "smooth" });
          }}>
            <span className="arrow" />
            See how it works
          </button>
        </div>


        <div className="hero-stats fade-up fade-up-4">
          <div className="stat-card">
            <div className="stat-number">30K</div>
            <div className="stat-label">Characters per PDF</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">A–D</div>
            <div className="stat-label">Options per question</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">100%</div>
            <div className="stat-label">AI generated</div>
          </div>
        </div>
      </section>


      <div className="marquee-section">
        <div className="marquee-track">
          {Array(2).fill(null).map((_, i) => (
            <div key={i} style={{ display: "flex" }}>
              {["Upload PDF", "·", "Generate MCQs", "·", "Test Yourself", "·", "Track Progress", "·", "Download .docx", "·", "Score & Review", "·"].map((item, j) => (
                <span
                  key={j}
                  className={`marquee-item ${item === "·" ? "accent" : ""}`}
                >
                  {item}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>


      <section id="how" className="section">
        <div className="section-label">Process</div>
        <div className="section-title">How It Works</div>

        <div className="steps-grid">
          {[
            { icon: "📄", title: "Upload Your PDF", desc: "Drop any educational PDF — textbooks, lecture notes, study guides. Up to 30,000 characters analyzed per upload." },
            { icon: "✍️", title: "Set Instructions", desc: "Tell the AI what kind of questions you need. Hard conceptual? Numerical? Chapter-specific? You decide the style." },
            { icon: "⚡", title: "AI Generates MCQs", desc: "Gemini analyzes your content and produces unique, deduplicated multiple-choice questions with 4 options each." },
            { icon: "🎯", title: "Attempt & Score", desc: "Answer all questions interactively, submit, and get your score with correct/wrong breakdown and a percentage." },
            { icon: "📖", title: "Read Explanations", desc: "Every question comes with a detailed explanation so you learn the concept, not just the answer." },
            { icon: "⬇️", title: "Download as .docx", desc: "Export the full question set with metadata, correct answers, and explanations as a Word document." },
          ].map((step, i) => (
            <div key={i} className="step-card">
              <div className="step-number">{String(i + 1).padStart(2, "0")}</div>
              <div className="step-icon">{step.icon}</div>
              <div className="step-title">{step.title}</div>
              <div className="step-desc">{step.desc}</div>
            </div>
          ))}
        </div>
      </section>


      <section id="features" className="features-section">
        <div className="section-label">Capabilities</div>
        <div className="section-title">Everything You Need</div>

        <div className="features-grid">
          {[
            { icon: "🧠", title: "Conceptual Questions", desc: "Not just facts — the AI generates questions that test deep understanding of the material." },
            { icon: "🔢", title: "Math & Formula Support", desc: "LaTeX-rendered math expressions in both questions and explanations via KaTeX." },
            { icon: "🚫", title: "Duplicate Removal", desc: "Smart deduplication ensures every question is unique — no repetitive MCQs in your set." },
            { icon: "📊", title: "Score Tracking", desc: "Your quiz results are saved to MongoDB tied to your account so you can review past attempts." },
            { icon: "🏷️", title: "Rich Metadata", desc: "Each question includes topic, unit, and page number so you know exactly where it came from." },
            { icon: "📝", title: "Word Export", desc: "Download a professionally formatted .docx with answers highlighted green and full explanations." },
          ].map((f, i) => (
            <div key={i} className="feature-card">
              <div className="feature-icon">{f.icon}</div>
              <div className="feature-title">{f.title}</div>
              <div className="feature-desc">{f.desc}</div>
            </div>
          ))}
        </div>
      </section>


      <section className="cta-section">
        <div className="cta-eyebrow">Ready to begin?</div>
        <h2 className="cta-title">
          Turn Any PDF<br />Into a Quiz.
        </h2>
        <p className="cta-sub">
          No setup. No credit card. Just upload your PDF and start
          learning smarter in under 60 seconds.
        </p>
        <button
          className="btn-cta"
          onClick={() => router.push("/mcq")}
        >
          Generate MCQs Now
        </button>
      </section>


      <footer>
        <div className="footer-logo">Smaran·AI</div>
        <div className="footer-copy">© {new Date().getFullYear()} — AI-Powered Learning</div>
      </footer>
    </>
  );
}
