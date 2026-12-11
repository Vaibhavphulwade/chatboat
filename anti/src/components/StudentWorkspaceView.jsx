import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  FileText,
  GraduationCap,
  LifeBuoy,
  LogOut,
  MessageSquare,
  Pin,
  RefreshCw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Ticket,
  X,
} from 'lucide-react';
import {
  ACADEMIC_YEARS,
  PROGRAMMES,
  SEMESTERS,
  WORKSPACE_QUICK_PROMPTS,
} from '../data/campusData';
import {
  createStudentTicket,
  fetchNoticesFeed,
  fetchStudentTickets,
  getAuthToken,
  queryStudentChatbot,
} from '../services/apiClient';
import { ErrorAlert, LoadingSpinner } from './StatusFeedback';

const NOTICE_CATEGORIES = ['All', 'Exams', 'Scholarships', 'Campus', 'Hostel'];

const INITIAL_CHAT_MESSAGES = [
  {
    id: 'msg-welcome',
    role: 'bot',
    status: 'answered',
    text: 'Welcome to your Student Workspace. Set your course context above and ask any campus policy question—answers are fetched live from the CampusMate FastAPI backend.',
    source: {
      title: 'University Student Handbook & Helpdesk Index',
      code: 'GEN-2026-1.0',
      pageNumber: 4,
      version: 'v1.4',
      updatedAt: 'Verified live',
      snippet:
        'Helpdesk Directory (p. 4): All Student Workspace answers include clickable policy citations, page numbers, and document versions.',
    },
  },
];

function getTicketStatusClass(status) {
  if (status === 'Resolved') return 'resolved';
  if (status === 'In Review') return 'review';
  return 'open';
}

export default function StudentWorkspaceView({
  session,
  notices,
  onUpdateNotices,
  tickets,
  onUpdateTickets,
  onCreateTicket,
  onOpenSignIn,
  onSignOut,
}) {
  const [activeTab, setActiveTab] = useState('chat');

  // Course context bar state
  const [courseContext, setCourseContext] = useState({
    programme: 'B.Tech Computer Science',
    semester: '',
    academicYear: '2026-27',
  });

  // Chat state
  const [messages, setMessages] = useState(INITIAL_CHAT_MESSAGES);
  const [input, setInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState('');
  const [lastFailedQuery, setLastFailedQuery] = useState('');
  const [creatingTicketMsgId, setCreatingTicketMsgId] = useState(null);
  const [ticketCreateError, setTicketCreateError] = useState('');
  const [activeSourceModal, setActiveSourceModal] = useState(null);

  // Noticeboard state
  const [noticeCategory, setNoticeCategory] = useState('All');
  const [noticesLoading, setNoticesLoading] = useState(false);
  const [noticesError, setNoticesError] = useState('');

  // Ticket tracker state
  const [ticketFilter, setTicketFilter] = useState('All');
  const [ticketsLoading, setTicketsLoading] = useState(false);
  const [ticketsError, setTicketsError] = useState('');

  const hasJwt = Boolean(getAuthToken());

  const isContextComplete = Boolean(
    courseContext.programme && courseContext.semester && courseContext.academicYear
  );

  const loadNotices = useCallback(async () => {
    setNoticesLoading(true);
    setNoticesError('');
    try {
      const feed = await fetchNoticesFeed({ includeRetired: false });
      onUpdateNotices(feed);
    } catch (err) {
      setNoticesError(err.message || 'Could not load the live noticeboard feed.');
    } finally {
      setNoticesLoading(false);
    }
  }, [onUpdateNotices]);

  const loadTickets = useCallback(async () => {
    setTicketsLoading(true);
    setTicketsError('');
    try {
      const list = await fetchStudentTickets();
      onUpdateTickets(list);
    } catch (err) {
      setTicketsError(err.message || 'Could not fetch your helpdesk tickets.');
    } finally {
      setTicketsLoading(false);
    }
  }, [onUpdateTickets]);

  useEffect(() => {
    loadNotices();
    loadTickets();
  }, [loadNotices, loadTickets]);

  const activeNotices = useMemo(
    () => notices.filter((n) => n.status !== 'Retired'),
    [notices]
  );

  const filteredNotices = useMemo(() => {
    if (noticeCategory === 'All') return activeNotices;
    return activeNotices.filter((notice) => notice.category === noticeCategory);
  }, [activeNotices, noticeCategory]);

  const filteredTickets = useMemo(() => {
    if (ticketFilter === 'All') return tickets;
    return tickets.filter((t) => t.status === ticketFilter);
  }, [tickets, ticketFilter]);

  const updateCourseField = (field, value) => {
    setCourseContext((prev) => ({ ...prev, [field]: value }));
  };

  const resetCourseContext = () => {
    setCourseContext({ programme: '', semester: '', academicYear: '' });
  };

  const submitChatQuery = async (queryText, overrideContext, appendUserBubble = true) => {
    const trimmed = queryText.trim();
    if (!trimmed || chatLoading) return;

    setChatError('');
    setLastFailedQuery('');

    if (appendUserBubble) {
      setMessages((prev) => [
        ...prev,
        {
          id: `user-${Date.now()}`,
          role: 'user',
          text: trimmed,
        },
      ]);
      setInput('');
    }

    setChatLoading(true);
    try {
      const effectiveContext = overrideContext || courseContext;
      const response = await queryStudentChatbot({
        query: trimmed,
        courseContext: effectiveContext,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `bot-${Date.now() + 1}`,
          role: 'bot',
          ...response,
          createdTicketId: null,
        },
      ]);
    } catch (err) {
      setChatError(err.message || 'Failed to get a response from CampusMate.');
      setLastFailedQuery(trimmed);
    } finally {
      setChatLoading(false);
    }
  };

  const handleChatSubmit = (event) => {
    event.preventDefault();
    submitChatQuery(input);
  };

  const handleResolveMissingContext = async (message) => {
    if (!isContextComplete || chatLoading) return;
    setMessages((prev) =>
      prev.map((m) => (m.id === message.id ? { ...m, contextResolved: true } : m))
    );
    await submitChatQuery(message.originalQuery, courseContext, false);
  };

  const handleRaiseTicket = async (message) => {
    if (message.createdTicketId || creatingTicketMsgId) return;
    setCreatingTicketMsgId(message.id);
    setTicketCreateError('');

    const contextSummary = [
      courseContext.programme || 'Programme Unspecified',
      courseContext.semester || 'Semester Unspecified',
      courseContext.academicYear || 'AY Unspecified',
    ].join(' · ');

    try {
      const created = await createStudentTicket({
        subject: message.suggestedSubject || 'Student policy exception request',
        department: message.department || 'Student Services',
        courseContext: contextSummary,
        query: message.suggestedSubject || '',
      });

      if (onCreateTicket) {
        onCreateTicket(created);
      }

      setMessages((prev) =>
        prev.map((m) =>
          m.id === message.id ? { ...m, createdTicketId: created.id } : m
        )
      );
    } catch (err) {
      setTicketCreateError(err.message || 'Could not raise helpdesk ticket. Please try again.');
    } finally {
      setCreatingTicketMsgId(null);
    }
  };

  const handleAskFromNotice = (notice) => {
    setActiveTab('chat');
    submitChatQuery(`Explain the policy details for notice: ${notice.title}`);
  };

  return (
    <section className="page-section">
      <div className="container">
        {/* Session Status Bar */}
        <div className="admin-session-bar">
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.65rem' }}>
            {hasJwt && session ? (
              <>
                <span className="status-pill">
                  <ShieldCheck size={13} />
                  JWT Authenticated
                </span>
                <span style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                  Signed in as{' '}
                  <strong style={{ color: 'var(--text-primary)' }}>{session.email}</strong>
                </span>
              </>
            ) : (
              <>
                <span className="context-status-pill incomplete">
                  <AlertTriangle size={13} />
                  Not Signed In
                </span>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  Protected chat and ticket routes require a JWT token from Sign In.
                </span>
              </>
            )}
          </div>

          {hasJwt ? (
            <button
              type="button"
              className="context-clear-btn"
              onClick={onSignOut}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
            >
              <LogOut size={14} />
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              className="prompt-chip active"
              onClick={onOpenSignIn}
            >
              Sign In Now &rarr;
            </button>
          )}
        </div>

        {/* Workspace Header + Navigation Tabs */}
        <div className="workspace-header">
          <div>
            <h1 className="section-title" style={{ fontSize: '1.85rem' }}>
              Student Workspace
            </h1>
            <p className="section-subtitle">
              Verify campus policies with course context, browse live notices, and track tickets.
            </p>
          </div>

          <div className="workspace-tabs" role="tablist" aria-label="Workspace Sections">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'chat'}
              className={`workspace-tab ${activeTab === 'chat' ? 'active' : ''}`}
              onClick={() => setActiveTab('chat')}
            >
              <MessageSquare size={16} />
              Helpdesk Chat
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'noticeboard'}
              className={`workspace-tab ${activeTab === 'noticeboard' ? 'active' : ''}`}
              onClick={() => setActiveTab('noticeboard')}
            >
              <Bell size={16} />
              Noticeboard
              <span className="tab-count">{activeNotices.length}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'tickets'}
              className={`workspace-tab ${activeTab === 'tickets' ? 'active' : ''}`}
              onClick={() => setActiveTab('tickets')}
            >
              <Ticket size={16} />
              My Tickets
              <span className="tab-count">{tickets.length}</span>
            </button>
          </div>
        </div>

        {/* Course Context Bar */}
        <div className="context-bar" aria-label="Course Context Bar">
          <div className="context-bar-top">
            <span className="context-bar-title">
              <GraduationCap size={17} className="trust-icon" />
              Course Context
            </span>
            <span className={`context-status-pill ${isContextComplete ? 'ready' : 'incomplete'}`}>
              {isContextComplete ? (
                <>
                  <CheckCircle2 size={13} />
                  Context Complete
                </>
              ) : (
                <>
                  <AlertTriangle size={13} />
                  Missing Course Details
                </>
              )}
            </span>
          </div>

          <div className="context-fields-grid">
            <div className="context-field">
              <label htmlFor="ctx-programme">Programme</label>
              <select
                id="ctx-programme"
                className="context-select"
                value={courseContext.programme}
                onChange={(e) => updateCourseField('programme', e.target.value)}
              >
                <option value="">Select Programme...</option>
                {PROGRAMMES.map((prog) => (
                  <option key={prog} value={prog}>
                    {prog}
                  </option>
                ))}
              </select>
            </div>

            <div className="context-field">
              <label htmlFor="ctx-semester">Semester</label>
              <select
                id="ctx-semester"
                className="context-select"
                value={courseContext.semester}
                onChange={(e) => updateCourseField('semester', e.target.value)}
              >
                <option value="">Select Semester...</option>
                {SEMESTERS.map((sem) => (
                  <option key={sem} value={sem}>
                    {sem}
                  </option>
                ))}
              </select>
            </div>

            <div className="context-field">
              <label htmlFor="ctx-year">Academic Year</label>
              <select
                id="ctx-year"
                className="context-select"
                value={courseContext.academicYear}
                onChange={(e) => updateCourseField('academicYear', e.target.value)}
              >
                <option value="">Select Year...</option>
                {ACADEMIC_YEARS.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              className="context-clear-btn"
              onClick={resetCourseContext}
              title="Clear course context"
            >
              Clear
            </button>
          </div>
        </div>

        {/* TAB 1: HELPDESK CHAT */}
        {activeTab === 'chat' && (
          <div className="portal-layout">
            <aside className="panel-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600 }}>
                <BookOpen size={18} className="trust-icon" />
                Quick Policy Prompts
              </div>
              <p style={{ margin: '0.4rem 0 0', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                Send a prompt to the FastAPI chat endpoint to test <strong>answered</strong>,{' '}
                <strong>needs_context</strong>, and <strong>escalated</strong> states.
              </p>
              <div className="topic-list">
                {WORKSPACE_QUICK_PROMPTS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="topic-btn"
                    disabled={chatLoading}
                    onClick={() => submitChatQuery(item.question)}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.4rem',
                        fontWeight: 600,
                      }}
                    >
                      <span>{item.label}</span>
                      <span
                        style={{
                          fontSize: '0.68rem',
                          fontFamily: 'var(--font-mono)',
                          color: '#a3e635',
                        }}
                      >
                        {item.badge}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </aside>

            <div className="panel-card chat-workspace">
              <div className="chat-card-header">
                <span style={{ fontWeight: 600, fontSize: '0.94rem' }}>
                  CampusMate Assistant
                </span>
                <span className="status-pill">
                  <CheckCircle2 size={12} />
                  {courseContext.programme || 'General'} &bull;{' '}
                  {courseContext.semester || 'No Semester'}
                </span>
              </div>

              <div className="chat-messages-scroll">
                {messages.map((msg) => (
                  <div key={msg.id} className={`msg-row ${msg.role}`}>
                    <span className="msg-label">
                      {msg.role === 'user' ? 'You' : `CampusMate · ${msg.status || 'answered'}`}
                    </span>

                    <div className={`msg-bubble ${msg.role}`}>
                      <div>{msg.text}</div>

                      {/* STATE 1: ANSWERED */}
                      {msg.role === 'bot' && msg.status === 'answered' && msg.source && (
                        <button
                          type="button"
                          className="source-badge-btn"
                          onClick={() => setActiveSourceModal(msg.source)}
                          title="Click to inspect cited document excerpt"
                        >
                          <span className="source-badge-main">
                            <FileText size={15} />
                            {msg.source.title}
                            <ExternalLink size={13} />
                          </span>
                          <span className="source-badge-meta">
                            <span className="meta-pill">p. {msg.source.pageNumber}</span>
                            <span className="meta-pill">{msg.source.version}</span>
                            <span className="meta-pill">{msg.source.code}</span>
                          </span>
                        </button>
                      )}

                      {/* STATE 2: NEEDS CONTEXT */}
                      {msg.role === 'bot' && msg.status === 'needs_context' && (
                        <div className="state-card needs-context">
                          <div className="state-card-head">
                            <AlertTriangle size={15} />
                            Course Details Required ({msg.missingFields.join(', ')})
                          </div>

                          <div className="inline-context-grid">
                            <select
                              aria-label="Select Programme"
                              className="context-select"
                              value={courseContext.programme}
                              onChange={(e) => updateCourseField('programme', e.target.value)}
                            >
                              <option value="">Programme...</option>
                              {PROGRAMMES.map((p) => (
                                <option key={p} value={p}>
                                  {p}
                                </option>
                              ))}
                            </select>

                            <select
                              aria-label="Select Semester"
                              className="context-select"
                              value={courseContext.semester}
                              onChange={(e) => updateCourseField('semester', e.target.value)}
                            >
                              <option value="">Semester...</option>
                              {SEMESTERS.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>

                            <select
                              aria-label="Select Academic Year"
                              className="context-select"
                              value={courseContext.academicYear}
                              onChange={(e) => updateCourseField('academicYear', e.target.value)}
                            >
                              <option value="">Academic Year...</option>
                              {ACADEMIC_YEARS.map((y) => (
                                <option key={y} value={y}>
                                  {y}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                            <button
                              type="button"
                              className="btn btn-primary"
                              style={{ padding: '0.52rem 1rem', fontSize: '0.84rem' }}
                              disabled={!isContextComplete || msg.contextResolved || chatLoading}
                              onClick={() => handleResolveMissingContext(msg)}
                            >
                              {msg.contextResolved
                                ? 'Context Applied'
                                : isContextComplete
                                  ? 'Apply & Get Answer'
                                  : 'Select All 3 Fields Above'}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* STATE 3: ESCALATED */}
                      {msg.role === 'bot' && msg.status === 'escalated' && (
                        <div className="state-card escalated">
                          <div className="state-card-head">
                            <ShieldAlert size={15} />
                            Escalation Recommended · {msg.department}
                          </div>
                          <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                            {msg.reason}
                          </div>

                          {!msg.createdTicketId ? (
                            <div>
                              <button
                                type="button"
                                className="btn btn-primary"
                                style={{ padding: '0.58rem 1.05rem', fontSize: '0.86rem' }}
                                disabled={creatingTicketMsgId === msg.id}
                                onClick={() => handleRaiseTicket(msg)}
                              >
                                {creatingTicketMsgId === msg.id ? (
                                  <LoadingSpinner inline size="sm" label="Creating ticket..." />
                                ) : (
                                  <>
                                    <LifeBuoy size={15} />
                                    Raise Helpdesk Ticket
                                  </>
                                )}
                              </button>
                            </div>
                          ) : (
                            <div className="ticket-created-box">
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                                <CheckCircle2 size={15} />
                                Ticket created: <strong>{msg.createdTicketId}</strong>
                              </span>
                              <button
                                type="button"
                                onClick={() => setActiveTab('tickets')}
                                style={{
                                  background: 'transparent',
                                  border: 'none',
                                  color: '#a3e635',
                                  fontWeight: 700,
                                  textDecoration: 'underline',
                                  padding: 0,
                                }}
                              >
                                Track Ticket &rarr;
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {chatLoading && (
                  <div className="msg-row bot">
                    <span className="msg-label">CampusMate</span>
                    <div className="msg-bubble bot">
                      <LoadingSpinner
                        inline
                        size="sm"
                        label="Querying verified campus knowledge base..."
                      />
                    </div>
                  </div>
                )}

                {chatError && (
                  <ErrorAlert
                    title="Unable to fetch answer"
                    message={chatError}
                    onRetry={
                      lastFailedQuery
                        ? () => submitChatQuery(lastFailedQuery, courseContext, false)
                        : undefined
                    }
                    onDismiss={() => setChatError('')}
                  />
                )}

                {ticketCreateError && (
                  <ErrorAlert
                    title="Could not create helpdesk ticket"
                    message={ticketCreateError}
                    onDismiss={() => setTicketCreateError('')}
                  />
                )}
              </div>

              <form className="chat-input-bar" onSubmit={handleChatSubmit}>
                <input
                  type="text"
                  className="chat-input"
                  placeholder="Ask about deadlines, exam credits, waivers, or campus rules..."
                  value={input}
                  onChange={(e) => {
                    setInput(e.target.value);
                    if (chatError) setChatError('');
                  }}
                  disabled={chatLoading}
                  aria-label="Ask CampusMate"
                />
                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ padding: '0.7rem 1.1rem' }}
                  disabled={chatLoading}
                >
                  {chatLoading ? (
                    <LoadingSpinner inline size="sm" label="Sending..." />
                  ) : (
                    <>
                      <Send size={16} />
                      Ask
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* TAB 2: LIVE NOTICEBOARD */}
        {activeTab === 'noticeboard' && (
          <div>
            <div className="filter-row">
              <div className="filter-pills" role="group" aria-label="Filter notices by category">
                {NOTICE_CATEGORIES.map((category) => (
                  <button
                    key={category}
                    type="button"
                    className={`prompt-chip ${noticeCategory === category ? 'active' : ''}`}
                    onClick={() => setNoticeCategory(category)}
                  >
                    {category}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  {filteredNotices.length} official notices
                </span>
                <button
                  type="button"
                  className="icon-action-btn"
                  onClick={loadNotices}
                  disabled={noticesLoading}
                >
                  <RefreshCw size={13} />
                  Refresh
                </button>
              </div>
            </div>

            {noticesError && (
              <ErrorAlert
                title="Noticeboard sync error"
                message={noticesError}
                onRetry={loadNotices}
                onDismiss={() => setNoticesError('')}
              />
            )}

            {noticesLoading ? (
              <div className="panel-card">
                <LoadingSpinner label="Fetching live campus notices..." />
              </div>
            ) : (
              <div className="notice-grid">
                {filteredNotices.map((notice) => (
                  <article
                    key={notice.id}
                    className={`notice-card ${notice.pinned ? 'pinned' : ''}`}
                  >
                    <div>
                      <div className="notice-meta-row" style={{ marginBottom: '0.65rem' }}>
                        <span className={`category-tag ${notice.pinned ? 'pinned' : ''}`}>
                          {notice.pinned && <Pin size={12} />}
                          {notice.category}
                        </span>
                        <span>{notice.publishedAt}</span>
                      </div>

                      <h2 style={{ margin: '0 0 0.45rem', fontSize: '1.06rem', fontWeight: 700 }}>
                        {notice.title}
                      </h2>
                      <p style={{ margin: 0, fontSize: '0.89rem', color: 'var(--text-secondary)' }}>
                        {notice.summary}
                      </p>
                    </div>

                    <div
                      className="notice-meta-row"
                      style={{
                        paddingTop: '0.75rem',
                        borderTop: '1px solid var(--border-subtle)',
                      }}
                    >
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}>
                        {notice.department} &bull; {notice.documentRef}
                      </span>
                      <button
                        type="button"
                        className="prompt-chip active"
                        onClick={() => handleAskFromNotice(notice)}
                      >
                        Ask CampusMate
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: MY TICKETS */}
        {activeTab === 'tickets' && (
          <div>
            <div className="filter-row">
              <div className="filter-pills" role="group" aria-label="Filter tickets by status">
                {['All', 'Open', 'In Review', 'Resolved'].map((status) => (
                  <button
                    key={status}
                    type="button"
                    className={`prompt-chip ${ticketFilter === status ? 'active' : ''}`}
                    onClick={() => setTicketFilter(status)}
                  >
                    {status}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  {filteredTickets.length} ticket{filteredTickets.length === 1 ? '' : 's'}
                </span>
                <button
                  type="button"
                  className="icon-action-btn"
                  onClick={loadTickets}
                  disabled={ticketsLoading}
                >
                  <RefreshCw size={13} />
                  Refresh
                </button>
              </div>
            </div>

            {ticketsError && (
              <ErrorAlert
                title="Could not load tickets"
                message={ticketsError}
                onRetry={loadTickets}
                onDismiss={() => setTicketsError('')}
              />
            )}

            {ticketsLoading ? (
              <div className="panel-card">
                <LoadingSpinner label="Loading your helpdesk tickets..." />
              </div>
            ) : (
              <div className="tickets-list">
                {filteredTickets.map((ticket) => (
                  <article key={ticket.id} className="ticket-row-card">
                    <div className="ticket-row-top">
                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.6rem' }}>
                        <span className="ticket-id-code">{ticket.id}</span>
                        <span style={{ fontWeight: 700, fontSize: '1rem' }}>{ticket.subject}</span>
                      </div>
                      <span className={`ticket-status-pill ${getTicketStatusClass(ticket.status)}`}>
                        {ticket.status}
                      </span>
                    </div>

                    <p style={{ margin: 0, fontSize: '0.89rem', color: 'var(--text-secondary)' }}>
                      {ticket.lastUpdate}
                    </p>

                    <div className="notice-meta-row">
                      <span>
                        {ticket.department} &bull; Priority: <strong>{ticket.priority}</strong>
                      </span>
                      <span>
                        {ticket.courseContext} &bull; {ticket.createdAt}
                      </span>
                    </div>

                    {ticket.replies && ticket.replies.length > 0 && (
                      <div className="reply-thread">
                        {ticket.replies.map((rep) => (
                          <div key={rep.id} className="reply-item">
                            <div className="reply-meta">
                              <span>{rep.author}</span>
                              <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>
                                {rep.timestamp}
                              </span>
                            </div>
                            <div style={{ fontSize: '0.86rem', color: 'var(--text-primary)' }}>
                              {rep.body}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Clickable Source Document Modal */}
      {activeSourceModal && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="source-modal-title"
          onClick={() => setActiveSourceModal(null)}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: '1rem',
                marginBottom: '1rem',
              }}
            >
              <div>
                <span className="status-pill" style={{ marginBottom: '0.55rem' }}>
                  Verified Source Document
                </span>
                <h2 id="source-modal-title" style={{ margin: 0, fontSize: '1.15rem' }}>
                  {activeSourceModal.title}
                </h2>
              </div>
              <button
                type="button"
                className="mobile-menu-btn"
                style={{ display: 'inline-flex' }}
                onClick={() => setActiveSourceModal(null)}
                aria-label="Close source preview"
              >
                <X size={18} />
              </button>
            </div>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '0.5rem',
                marginBottom: '1rem',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.78rem',
              }}
            >
              <span className="meta-pill">Doc ID: {activeSourceModal.code}</span>
              <span className="meta-pill">Page: {activeSourceModal.pageNumber}</span>
              <span className="meta-pill">Version: {activeSourceModal.version}</span>
              <span className="meta-pill">{activeSourceModal.updatedAt}</span>
            </div>

            <div className="citation-box" style={{ marginTop: 0 }}>
              <div className="citation-header">
                <span>Official Policy Excerpt</span>
                <span>Page {activeSourceModal.pageNumber}</span>
              </div>
              <div className="citation-snippet">{activeSourceModal.snippet}</div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
