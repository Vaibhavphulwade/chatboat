import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  Clock3,
  FileCheck2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { VERIFIED_FAQ_PROMPTS } from '../data/campusData';

const FEATURE_CARDS = [
  {
    icon: FileCheck2,
    title: 'Direct Policy Citations',
    description:
      'Every response links to the exact university handbook section, registrar rule, and verification timestamp.',
  },
  {
    icon: Clock3,
    title: '24/7 Instant Helpdesk',
    description:
      'Skip advising queues for deadlines, financial aid, housing move-in, and campus facility hours.',
  },
  {
    icon: BookOpenCheck,
    title: 'Department-Synced Knowledge',
    description:
      'Admins update official documents in real time so students never act on outdated PDFs or rumors.',
  },
];

export default function HeroSection({ onCreateAccount, onSignIn, onOpenPortal }) {
  const [selectedPromptId, setSelectedPromptId] = useState(VERIFIED_FAQ_PROMPTS[0].id);

  const activePrompt =
    VERIFIED_FAQ_PROMPTS.find((item) => item.id === selectedPromptId) || VERIFIED_FAQ_PROMPTS[0];

  return (
    <>
      <section className="hero-section">
        <div className="container hero-grid">
          <div>
            <div className="hero-badge">
              <span className="hero-badge-dot" aria-hidden="true" />
              CampusMate Smart Student Helpdesk
            </div>

            <h1 className="hero-title">
              Campus answers students{' '}
              <span className="hero-title-accent">can verify</span>
            </h1>

            <p className="hero-description">
              Get instant, 24/7 help with registration deadlines, financial aid, housing, and
              academic policies—every answer grounded in official university handbooks with live
              source citations.
            </p>

            <div className="hero-actions">
              <button type="button" className="btn btn-primary" onClick={onCreateAccount}>
                Create Account
                <ArrowRight size={17} />
              </button>
              <button type="button" className="btn btn-secondary" onClick={onSignIn}>
                Sign In
              </button>
            </div>

            <div className="hero-trust-row">
              <span className="trust-item">
                <ShieldCheck size={16} className="trust-icon" />
                Cited official policies
              </span>
              <span className="trust-item">
                <CheckCircle2 size={16} className="trust-icon" />
                Zero unverified guesses
              </span>
              <span className="trust-item">
                <Sparkles size={16} className="trust-icon" />
                Synced with Registrar &amp; Aid
              </span>
            </div>
          </div>

          <div className="chat-card" aria-label="Interactive Helpdesk Preview">
            <div className="chat-card-header">
              <div className="chat-card-title-group">
                <span style={{ fontWeight: 600, fontSize: '0.92rem' }}>
                  CampusMate Live Preview
                </span>
              </div>
              <span className="status-pill">
                <CheckCircle2 size={12} />
                {activePrompt.sourceCode}
              </span>
            </div>

            <div className="chat-card-body">
              <div className="msg-row user">
                <span className="msg-label">Student Question</span>
                <div className="msg-bubble user">{activePrompt.question}</div>
              </div>

              <div className="msg-row bot">
                <span className="msg-label">CampusMate Verified Reply</span>
                <div className="msg-bubble bot">
                  <div>{activePrompt.answer}</div>
                  <div className="citation-box">
                    <div className="citation-header">
                      <span>Source: {activePrompt.sourceTitle}</span>
                      <span>{activePrompt.updatedAt}</span>
                    </div>
                    <div className="citation-snippet">{activePrompt.snippet}</div>
                  </div>
                </div>
              </div>

              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '0.45rem',
                  }}
                >
                  <span className="msg-label">Try a verified topic</span>
                  <button
                    type="button"
                    onClick={onOpenPortal}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: '#a3e635',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      padding: 0,
                    }}
                  >
                    Open Student Portal &rarr;
                  </button>
                </div>
                <div className="quick-prompts">
                  {VERIFIED_FAQ_PROMPTS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`prompt-chip ${selectedPromptId === item.id ? 'active' : ''}`}
                      onClick={() => setSelectedPromptId(item.id)}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="features-section">
        <div className="container">
          <div className="section-header">
            <h2 className="section-title">Built for accuracy across every campus office</h2>
            <p className="section-subtitle">
              Designed so students can trust every deadline, fee rule, and policy reference.
            </p>
          </div>

          <div className="features-grid">
            {FEATURE_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <article key={card.title} className="feature-card">
                  <div className="feature-icon-box" aria-hidden="true">
                    <Icon size={20} />
                  </div>
                  <h3>{card.title}</h3>
                  <p>{card.description}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
