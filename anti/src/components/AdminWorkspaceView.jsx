import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Archive,
  CalendarClock,
  CheckCircle2,
  Edit3,
  FileCheck2,
  FilePlus2,
  FileUp,
  LogOut,
  MessageSquareReply,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Ticket,
  Trash2,
} from 'lucide-react';
import {
  deleteAdminTimetableEntry,
  extractPdfText,
  fetchAdminTickets,
  fetchAdminTimetable,
  fetchNoticesFeed,
  publishKnowledgeItem,
  saveAdminTimetableEntry,
  sendAdminTicketReply,
  updateAdminTicketStatus,
  updateNoticeRetirement,
} from '../services/apiClient';
import { ErrorAlert, LoadingSpinner } from './StatusFeedback';

const DEPARTMENTS = [
  'Controller of Examinations',
  'Office of Financial Aid',
  'Academic Advising',
  'Registrar Office',
  'University Libraries',
  'Residential Life',
];

const CATEGORIES = ['Exams', 'Scholarships', 'Campus', 'Hostel', 'Academic'];

const EMPTY_SUBJECT_FORM = {
  subjectName: '',
  aliases: '',
  date: '',
  time: '',
  venue: '',
};

function getTicketStatusClass(status) {
  if (status === 'Resolved') return 'resolved';
  if (status === 'In Review') return 'review';
  return 'open';
}

export default function AdminWorkspaceView({
  staffEmail = 'registrar-admin@university.edu',
  notices,
  onUpdateNotices,
  tickets,
  onUpdateTickets,
  onSignOut,
}) {
  const [activeTab, setActiveTab] = useState('publish');

  // --- TAB 1: PUBLISH KNOWLEDGE STATE ---
  const [inputMode, setInputMode] = useState('pdf'); // 'pdf' | 'faq'
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [knowledgeTitle, setKnowledgeTitle] = useState('');
  const [knowledgeCategory, setKnowledgeCategory] = useState('Exams');
  const [knowledgeDepartment, setKnowledgeDepartment] = useState(DEPARTMENTS[0]);
  const [docRef, setDocRef] = useState('REG-2026-NEW');
  const [docVersion, setDocVersion] = useState('v2.2');
  const [replaceNoticeId, setReplaceNoticeId] = useState('');
  const [extractedText, setExtractedText] = useState('');
  const [extractingPdf, setExtractingPdf] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [noticesLoading, setNoticesLoading] = useState(false);
  const [retiringId, setRetiringId] = useState(null);
  const [publishError, setPublishError] = useState('');
  const [publishFeedback, setPublishFeedback] = useState('');

  // --- TAB 2: EXAM TIMETABLE EDITOR STATE ---
  const [demoMode, setDemoMode] = useState(true);
  const [timetableEntries, setTimetableEntries] = useState([]);
  const [timetableLoading, setTimetableLoading] = useState(false);
  const [timetableSaving, setTimetableSaving] = useState(false);
  const [timetableError, setTimetableError] = useState('');
  const [subjectForm, setSubjectForm] = useState(EMPTY_SUBJECT_FORM);
  const [editingSubjectId, setEditingSubjectId] = useState(null);

  // --- TAB 3: HELPDESK TICKETS STATE ---
  const [ticketStatusFilter, setTicketStatusFilter] = useState('All');
  const [ticketSearch, setTicketSearch] = useState('');
  const [ticketsLoading, setTicketsLoading] = useState(false);
  const [ticketsError, setTicketsError] = useState('');
  const [replyDrafts, setReplyDrafts] = useState({});
  const [replyingTicketId, setReplyingTicketId] = useState(null);
  const [updatingStatusTicketId, setUpdatingStatusTicketId] = useState(null);

  const loadAdminNotices = useCallback(async () => {
    setNoticesLoading(true);
    setPublishError('');
    try {
      const feed = await fetchNoticesFeed({ includeRetired: true });
      onUpdateNotices(feed);
    } catch (err) {
      setPublishError(err.message || 'Could not load notices from FastAPI backend.');
    } finally {
      setNoticesLoading(false);
    }
  }, [onUpdateNotices]);

  const loadTimetable = useCallback(async (isDemo) => {
    setTimetableLoading(true);
    setTimetableError('');
    try {
      const rows = await fetchAdminTimetable(isDemo);
      setTimetableEntries(rows);
    } catch (err) {
      setTimetableError(err.message || 'Could not load exam timetable entries.');
    } finally {
      setTimetableLoading(false);
    }
  }, []);

  const loadTickets = useCallback(async () => {
    setTicketsLoading(true);
    setTicketsError('');
    try {
      const list = await fetchAdminTickets();
      onUpdateTickets(list);
    } catch (err) {
      setTicketsError(err.message || 'Could not load escalated student tickets.');
    } finally {
      setTicketsLoading(false);
    }
  }, [onUpdateTickets]);

  useEffect(() => {
    if (activeTab === 'publish') {
      loadAdminNotices();
    } else if (activeTab === 'timetable') {
      loadTimetable(demoMode);
    } else if (activeTab === 'tickets') {
      loadTickets();
    }
  }, [activeTab, demoMode, loadAdminNotices, loadTimetable, loadTickets]);

  const activeNoticesCount = notices.filter((n) => n.status !== 'Retired').length;
  const openTicketsCount = tickets.filter((t) => t.status !== 'Resolved').length;

  // PDF upload & backend extraction handler
  const handlePdfSelect = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploadedFileName(file.name);
    setPublishError('');
    setPublishFeedback('');
    setExtractingPdf(true);

    try {
      const result = await extractPdfText(file);
      setExtractedText(result.extractedText);
      if (!knowledgeTitle) {
        setKnowledgeTitle(
          result.suggestedTitle || file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ')
        );
      }
    } catch (err) {
      setPublishError(err.message || 'Failed to extract readable text from PDF.');
    } finally {
      setExtractingPdf(false);
    }
  };

  const handlePublishKnowledge = async (event) => {
    event.preventDefault();
    if (!knowledgeTitle.trim() || !extractedText.trim() || publishing) return;

    setPublishing(true);
    setPublishError('');
    setPublishFeedback('');

    try {
      await publishKnowledgeItem({
        inputMode,
        title: knowledgeTitle.trim(),
        department: knowledgeDepartment,
        category: knowledgeCategory,
        documentRef: docRef.trim() || 'KB-2026-NEW',
        version: docVersion.trim() || 'v1.0',
        content: extractedText.trim(),
        replaceNoticeId: replaceNoticeId || null,
      });

      const publishedTitle = knowledgeTitle.trim();
      const publishedVer = docVersion.trim() || 'v1.0';
      setPublishFeedback(
        replaceNoticeId
          ? `Approved & published "${publishedTitle}" (${publishedVer}) and retired the replaced notice.`
          : `Approved & published "${publishedTitle}" (${publishedVer}) to the live knowledge base.`
      );

      setKnowledgeTitle('');
      setExtractedText('');
      setUploadedFileName('');
      setReplaceNoticeId('');
      await loadAdminNotices();
    } catch (err) {
      setPublishError(err.message || 'Failed to publish knowledge item.');
    } finally {
      setPublishing(false);
    }
  };

  const toggleNoticeRetirement = async (notice) => {
    const willRetire = notice.status !== 'Retired';
    setRetiringId(notice.id);
    setPublishError('');
    try {
      await updateNoticeRetirement(notice.id, willRetire);
      await loadAdminNotices();
    } catch (err) {
      setPublishError(err.message || 'Failed to update notice status.');
    } finally {
      setRetiringId(null);
    }
  };

  // Exam Timetable Handlers
  const handleSaveSubject = async (event) => {
    event.preventDefault();
    if (!subjectForm.subjectName.trim() || !subjectForm.date || !subjectForm.time.trim()) return;

    setTimetableSaving(true);
    setTimetableError('');
    try {
      await saveAdminTimetableEntry(subjectForm, demoMode, editingSubjectId);
      setEditingSubjectId(null);
      setSubjectForm(EMPTY_SUBJECT_FORM);
      await loadTimetable(demoMode);
    } catch (err) {
      setTimetableError(err.message || 'Failed to save exam timetable entry.');
    } finally {
      setTimetableSaving(false);
    }
  };

  const handleEditSubject = (row) => {
    setEditingSubjectId(row.id);
    setSubjectForm({
      subjectName: row.subjectName,
      aliases: row.aliases,
      date: row.date,
      time: row.time,
      venue: row.venue,
    });
  };

  const handleDeleteSubject = async (id) => {
    setTimetableError('');
    try {
      await deleteAdminTimetableEntry(id, demoMode);
      if (editingSubjectId === id) {
        setEditingSubjectId(null);
        setSubjectForm(EMPTY_SUBJECT_FORM);
      }
      await loadTimetable(demoMode);
    } catch (err) {
      setTimetableError(err.message || 'Failed to delete exam timetable entry.');
    }
  };

  // Ticket Filters & Counts
  const ticketStats = useMemo(() => {
    const open = tickets.filter((t) => t.status === 'Open').length;
    const review = tickets.filter((t) => t.status === 'In Review').length;
    const resolved = tickets.filter((t) => t.status === 'Resolved').length;
    return { total: tickets.length, open, review, resolved };
  }, [tickets]);

  const filteredTickets = useMemo(() => {
    return tickets.filter((t) => {
      const matchesStatus = ticketStatusFilter === 'All' || t.status === ticketStatusFilter;
      const q = ticketSearch.trim().toLowerCase();
      const matchesQuery =
        !q ||
        t.id.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.department.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [tickets, ticketStatusFilter, ticketSearch]);

  const handleSendReply = async (ticketId) => {
    const body = (replyDrafts[ticketId] || '').trim();
    if (!body || replyingTicketId) return;

    setReplyingTicketId(ticketId);
    setTicketsError('');
    try {
      const updated = await sendAdminTicketReply(ticketId, body);
      onUpdateTickets((prev) => prev.map((t) => (t.id === ticketId ? updated : t)));
      setReplyDrafts((prev) => ({ ...prev, [ticketId]: '' }));
    } catch (err) {
      setTicketsError(err.message || 'Failed to send reply.');
    } finally {
      setReplyingTicketId(null);
    }
  };

  const handleChangeStatus = async (ticketId, nextStatus) => {
    setUpdatingStatusTicketId(ticketId);
    setTicketsError('');
    try {
      const updated = await updateAdminTicketStatus(ticketId, nextStatus);
      onUpdateTickets((prev) => prev.map((t) => (t.id === ticketId ? updated : t)));
    } catch (err) {
      setTicketsError(err.message || 'Failed to update ticket status.');
    } finally {
      setUpdatingStatusTicketId(null);
    }
  };

  return (
    <section className="page-section">
      <div className="container">
        {/* Staff Session Bar */}
        <div className="admin-session-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <span className="status-pill">
              <ShieldCheck size={13} />
              Staff JWT Active
            </span>
            <span style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
              Signed in as <strong style={{ color: 'var(--text-primary)' }}>{staffEmail}</strong>
            </span>
          </div>
          <button
            type="button"
            className="context-clear-btn"
            onClick={onSignOut}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <LogOut size={14} />
            Sign Out
          </button>
        </div>

        {/* Workspace Header & 3 Staff Tabs */}
        <div className="workspace-header">
          <div>
            <h1 className="section-title" style={{ fontSize: '1.85rem' }}>
              Admin Workspace
            </h1>
            <p className="section-subtitle">
              Publish verified policies, manage exam timetables, and resolve escalated tickets.
            </p>
          </div>

          <div className="workspace-tabs" role="tablist" aria-label="Admin Workspace Sections">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'publish'}
              className={`workspace-tab ${activeTab === 'publish' ? 'active' : ''}`}
              onClick={() => setActiveTab('publish')}
            >
              <FileCheck2 size={16} />
              Publish Knowledge
              <span className="tab-count">{activeNoticesCount}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'timetable'}
              className={`workspace-tab ${activeTab === 'timetable' ? 'active' : ''}`}
              onClick={() => setActiveTab('timetable')}
            >
              <CalendarClock size={16} />
              Exam Timetable Editor
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'tickets'}
              className={`workspace-tab ${activeTab === 'tickets' ? 'active' : ''}`}
              onClick={() => setActiveTab('tickets')}
            >
              <Ticket size={16} />
              Helpdesk Tickets
              <span className="tab-count">{openTicketsCount}</span>
            </button>
          </div>
        </div>

        {/* TAB 1: PUBLISH KNOWLEDGE */}
        {activeTab === 'publish' && (
          <>
            <ErrorAlert
              title="Knowledge publishing error"
              message={publishError}
              onRetry={loadAdminNotices}
              onDismiss={() => setPublishError('')}
            />

            <div className="admin-grid-2">
              <div className="panel-card">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.75rem',
                    marginBottom: '1rem',
                  }}
                >
                  <h2 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 700 }}>
                    New Policy or FAQ Submission
                  </h2>
                  <span className="status-pill">Review &amp; Approve</span>
                </div>

                <div className="auth-tabs" role="tablist" aria-label="Knowledge Input Mode">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={inputMode === 'pdf'}
                    className={`auth-tab ${inputMode === 'pdf' ? 'active' : ''}`}
                    onClick={() => setInputMode('pdf')}
                  >
                    Upload Readable PDF
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={inputMode === 'faq'}
                    className={`auth-tab ${inputMode === 'faq' ? 'active' : ''}`}
                    onClick={() => setInputMode('faq')}
                  >
                    Write FAQ / Policy
                  </button>
                </div>

                <form onSubmit={handlePublishKnowledge}>
                  {inputMode === 'pdf' && (
                    <label className="upload-dropzone" htmlFor="pdf-upload-input">
                      {extractingPdf ? (
                        <LoadingSpinner inline size="sm" label="Extracting text via FastAPI..." />
                      ) : (
                        <>
                          <FileUp size={24} className="trust-icon" />
                          <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>
                            {uploadedFileName
                              ? `Loaded: ${uploadedFileName}`
                              : 'Select a readable PDF to extract text'}
                          </div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                            Text-based PDFs only (.pdf, .txt) — extracted text appears below
                          </div>
                        </>
                      )}
                      <input
                        id="pdf-upload-input"
                        type="file"
                        accept=".pdf,.txt,.md"
                        onChange={handlePdfSelect}
                        disabled={extractingPdf || publishing}
                        style={{ display: 'none' }}
                      />
                    </label>
                  )}

                  <div className="form-group">
                    <label className="form-label" htmlFor="kb-title">
                      {inputMode === 'faq' ? 'FAQ Question / Policy Title' : 'Document Title'}
                    </label>
                    <input
                      id="kb-title"
                      type="text"
                      className="form-input"
                      placeholder="e.g., Revised End-Semester Exam Guidelines"
                      value={knowledgeTitle}
                      onChange={(e) => setKnowledgeTitle(e.target.value)}
                      disabled={publishing}
                      required
                    />
                  </div>

                  <div className="form-row-2">
                    <div className="form-group">
                      <label className="form-label" htmlFor="kb-dept">
                        Department
                      </label>
                      <select
                        id="kb-dept"
                        className="context-select"
                        value={knowledgeDepartment}
                        onChange={(e) => setKnowledgeDepartment(e.target.value)}
                        disabled={publishing}
                      >
                        {DEPARTMENTS.map((dept) => (
                          <option key={dept} value={dept}>
                            {dept}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-group">
                      <label className="form-label" htmlFor="kb-category">
                        Category
                      </label>
                      <select
                        id="kb-category"
                        className="context-select"
                        value={knowledgeCategory}
                        onChange={(e) => setKnowledgeCategory(e.target.value)}
                        disabled={publishing}
                      >
                        {CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="form-row-2">
                    <div className="form-group">
                      <label className="form-label" htmlFor="kb-ref">
                        Document Code
                      </label>
                      <input
                        id="kb-ref"
                        type="text"
                        className="form-input"
                        value={docRef}
                        onChange={(e) => setDocRef(e.target.value)}
                        disabled={publishing}
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label" htmlFor="kb-version">
                        Version Tag
                      </label>
                      <input
                        id="kb-version"
                        type="text"
                        className="form-input"
                        value={docVersion}
                        onChange={(e) => setDocVersion(e.target.value)}
                        disabled={publishing}
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="kb-replace">
                      Replace &amp; Retire Existing Notice (Optional)
                    </label>
                    <select
                      id="kb-replace"
                      className="context-select"
                      value={replaceNoticeId}
                      onChange={(e) => setReplaceNoticeId(e.target.value)}
                      disabled={publishing}
                    >
                      <option value="">Publish as new standalone entry</option>
                      {notices
                        .filter((n) => n.status !== 'Retired')
                        .map((n) => (
                          <option key={n.id} value={n.id}>
                            Replace: {n.title} ({n.documentRef})
                          </option>
                        ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <label className="form-label" htmlFor="kb-extracted-text">
                        Review Extracted Text / Policy Body
                      </label>
                      <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        {extractedText.trim() ? extractedText.trim().split(/\s+/).length : 0} words
                      </span>
                    </div>
                    <textarea
                      id="kb-extracted-text"
                      className="form-textarea"
                      placeholder="Upload a PDF above to review extracted text, or write the verified FAQ answer here..."
                      value={extractedText}
                      onChange={(e) => setExtractedText(e.target.value)}
                      disabled={publishing}
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    className="btn btn-primary"
                    style={{ width: '100%' }}
                    disabled={publishing || extractingPdf}
                  >
                    {publishing ? (
                      <LoadingSpinner inline size="sm" label="Publishing to FastAPI..." />
                    ) : (
                      <>
                        <FilePlus2 size={17} />
                        {replaceNoticeId
                          ? 'Approve & Publish Replacement'
                          : 'Approve & Publish to Knowledge Base'}
                      </>
                    )}
                  </button>
                </form>

                {publishFeedback && (
                  <div className="notice-banner" role="status">
                    <CheckCircle2 size={17} />
                    <span>{publishFeedback}</span>
                  </div>
                )}
              </div>

              {/* Right Panel: Retire Old Notices / Manage Published */}
              <div className="panel-card">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '1rem',
                  }}
                >
                  <div>
                    <h2 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 700 }}>
                      Active &amp; Retired Notices
                    </h2>
                    <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      Retire outdated circulars so students only cite current rules.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="icon-action-btn"
                    onClick={loadAdminNotices}
                    disabled={noticesLoading}
                  >
                    <RefreshCw size={13} />
                    Refresh
                  </button>
                </div>

                {noticesLoading ? (
                  <LoadingSpinner label="Loading notices..." />
                ) : (
                  <div className="tickets-list">
                    {notices.map((notice) => {
                      const isRetired = notice.status === 'Retired';
                      const isBusy = retiringId === notice.id;
                      return (
                        <article
                          key={notice.id}
                          className={`ticket-row-card ${isRetired ? 'retired-card' : ''}`}
                          style={{ padding: '0.95rem 1.05rem' }}
                        >
                          <div className="ticket-row-top">
                            <span className="category-tag">
                              {notice.documentRef} &bull; {notice.version || 'v1.0'}
                            </span>
                            {isRetired ? (
                              <span className="status-badge-retired">Retired</span>
                            ) : (
                              <span className="ticket-status-pill open">Published</span>
                            )}
                          </div>

                          <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>{notice.title}</div>
                          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                            {notice.summary}
                          </div>

                          <div className="notice-meta-row">
                            <span>
                              {notice.department} &bull; {notice.publishedAt}
                            </span>
                            <button
                              type="button"
                              className={`icon-action-btn ${isRetired ? '' : 'danger'}`}
                              disabled={isBusy}
                              onClick={() => toggleNoticeRetirement(notice)}
                            >
                              {isBusy ? (
                                <LoadingSpinner inline size="sm" label="Updating..." />
                              ) : isRetired ? (
                                <>
                                  <RotateCcw size={13} />
                                  Restore
                                </>
                              ) : (
                                <>
                                  <Archive size={13} />
                                  Retire Notice
                                </>
                              )}
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* TAB 2: EXAM TIMETABLE EDITOR */}
        {activeTab === 'timetable' && (
          <div>
            <div className={`demo-toggle-bar ${demoMode ? 'demo-active' : ''}`}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                {demoMode ? (
                  <ShieldAlert size={20} style={{ color: '#fbbf24' }} />
                ) : (
                  <ShieldCheck size={20} className="trust-icon" />
                )}
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>
                    {demoMode
                      ? 'Demo Mode Active — Sample Dates Isolated'
                      : 'Live Production Schedule Active'}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    {demoMode
                      ? 'Edits made here stay inside the isolated Demo sandbox and will not affect live student exam dates.'
                      : 'Changes apply directly to the official student exam timetable.'}
                  </div>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={demoMode}
                className="toggle-switch-btn"
                onClick={() => {
                  setDemoMode((prev) => !prev);
                  setEditingSubjectId(null);
                  setSubjectForm(EMPTY_SUBJECT_FORM);
                }}
              >
                <span className={`toggle-track ${demoMode ? 'on' : ''}`}>
                  <span className="toggle-thumb" />
                </span>
                <span>Demo Mode: {demoMode ? 'ON' : 'OFF'}</span>
              </button>
            </div>

            <ErrorAlert
              title="Timetable request failed"
              message={timetableError}
              onRetry={() => loadTimetable(demoMode)}
              onDismiss={() => setTimetableError('')}
            />

            <div className="admin-grid-2">
              <div className="panel-card">
                <h2 style={{ margin: '0 0 1rem', fontSize: '1.12rem', fontWeight: 700 }}>
                  {editingSubjectId ? 'Edit Subject Schedule' : 'Add Subject to Timetable'}
                </h2>

                <form onSubmit={handleSaveSubject}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="exam-subject">
                      Subject Name
                    </label>
                    <input
                      id="exam-subject"
                      type="text"
                      className="form-input"
                      placeholder="e.g., Computer Networks"
                      value={subjectForm.subjectName}
                      onChange={(e) =>
                        setSubjectForm((prev) => ({ ...prev, subjectName: e.target.value }))
                      }
                      disabled={timetableSaving}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="exam-aliases">
                      Aliases (comma-separated course codes / abbreviations)
                    </label>
                    <input
                      id="exam-aliases"
                      type="text"
                      className="form-input"
                      placeholder="e.g., CN, CS-305, Networks"
                      value={subjectForm.aliases}
                      onChange={(e) =>
                        setSubjectForm((prev) => ({ ...prev, aliases: e.target.value }))
                      }
                      disabled={timetableSaving}
                    />
                  </div>

                  <div className="form-row-2">
                    <div className="form-group">
                      <label className="form-label" htmlFor="exam-date">
                        Date
                      </label>
                      <input
                        id="exam-date"
                        type="date"
                        className="form-input"
                        value={subjectForm.date}
                        onChange={(e) =>
                          setSubjectForm((prev) => ({ ...prev, date: e.target.value }))
                        }
                        disabled={timetableSaving}
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label" htmlFor="exam-time">
                        Time
                      </label>
                      <input
                        id="exam-time"
                        type="text"
                        className="form-input"
                        placeholder="09:30 AM – 12:30 PM"
                        value={subjectForm.time}
                        onChange={(e) =>
                          setSubjectForm((prev) => ({ ...prev, time: e.target.value }))
                        }
                        disabled={timetableSaving}
                        required
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="exam-venue">
                      Venue
                    </label>
                    <input
                      id="exam-venue"
                      type="text"
                      className="form-input"
                      placeholder="e.g., Academic Block A · Hall 204"
                      value={subjectForm.venue}
                      onChange={(e) =>
                        setSubjectForm((prev) => ({ ...prev, venue: e.target.value }))
                      }
                      disabled={timetableSaving}
                      required
                    />
                  </div>

                  <div style={{ display: 'flex', gap: '0.65rem' }}>
                    <button
                      type="submit"
                      className="btn btn-primary"
                      style={{ flex: 1 }}
                      disabled={timetableSaving}
                    >
                      {timetableSaving ? (
                        <LoadingSpinner inline size="sm" label="Saving..." />
                      ) : editingSubjectId ? (
                        'Save Changes'
                      ) : (
                        'Add Subject'
                      )}
                    </button>
                    {editingSubjectId && (
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => {
                          setEditingSubjectId(null);
                          setSubjectForm(EMPTY_SUBJECT_FORM);
                        }}
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>
              </div>

              <div className="panel-card">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.65rem',
                    marginBottom: '1rem',
                  }}
                >
                  <h2 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 700 }}>
                    {demoMode ? 'Demo Timetable Entries' : 'Live Timetable Entries'}
                  </h2>
                  <span
                    className={`context-status-pill ${demoMode ? 'incomplete' : 'ready'}`}
                  >
                    {demoMode ? 'Demo Mode Isolated' : 'Live Schedule'}
                  </span>
                </div>

                {timetableLoading ? (
                  <LoadingSpinner label="Loading timetable..." />
                ) : (
                  <div className="timetable-table-wrap">
                    <table className="timetable-table">
                      <thead>
                        <tr>
                          <th>Subject &amp; Aliases</th>
                          <th>Date &amp; Time</th>
                          <th>Venue</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {timetableEntries.map((row) => (
                          <tr key={row.id}>
                            <td>
                              <div style={{ fontWeight: 600 }}>{row.subjectName}</div>
                              <div>
                                {row.aliases
                                  .split(',')
                                  .map((a) => a.trim())
                                  .filter(Boolean)
                                  .map((alias) => (
                                    <span key={alias} className="alias-tag">
                                      {alias}
                                    </span>
                                  ))}
                              </div>
                            </td>
                            <td>
                              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>
                                {row.date}
                              </div>
                              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                                {row.time}
                              </div>
                            </td>
                            <td style={{ fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
                              {row.venue}
                            </td>
                            <td>
                              <div style={{ display: 'flex', gap: '0.35rem' }}>
                                <button
                                  type="button"
                                  className="icon-action-btn"
                                  onClick={() => handleEditSubject(row)}
                                  aria-label={`Edit ${row.subjectName}`}
                                >
                                  <Edit3 size={13} />
                                </button>
                                <button
                                  type="button"
                                  className="icon-action-btn danger"
                                  onClick={() => handleDeleteSubject(row.id)}
                                  aria-label={`Delete ${row.subjectName}`}
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: HELPDESK TICKETS */}
        {activeTab === 'tickets' && (
          <div>
            <div className="kpi-strip">
              <div className="kpi-card">
                <div className="kpi-value">{ticketStats.total}</div>
                <div className="kpi-label">Total Escalated</div>
              </div>
              <div className="kpi-card">
                <div className="kpi-value" style={{ color: '#a3e635' }}>
                  {ticketStats.open}
                </div>
                <div className="kpi-label">Open Queue</div>
              </div>
              <div className="kpi-card">
                <div className="kpi-value" style={{ color: '#fbbf24' }}>
                  {ticketStats.review}
                </div>
                <div className="kpi-label">In Review</div>
              </div>
              <div className="kpi-card">
                <div className="kpi-value">{ticketStats.resolved}</div>
                <div className="kpi-label">Resolved</div>
              </div>
            </div>

            <div className="filter-row">
              <div className="filter-pills" role="group" aria-label="Filter tickets by status">
                {['All', 'Open', 'In Review', 'Resolved'].map((status) => (
                  <button
                    key={status}
                    type="button"
                    className={`prompt-chip ${ticketStatusFilter === status ? 'active' : ''}`}
                    onClick={() => setTicketStatusFilter(status)}
                  >
                    {status}
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <input
                  type="search"
                  className="chat-input"
                  style={{ maxWidth: '260px', padding: '0.52rem 0.85rem' }}
                  placeholder="Search ticket ID, subject, dept..."
                  value={ticketSearch}
                  onChange={(e) => setTicketSearch(e.target.value)}
                  aria-label="Search tickets"
                />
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

            <ErrorAlert
              title="Ticket dashboard error"
              message={ticketsError}
              onRetry={loadTickets}
              onDismiss={() => setTicketsError('')}
            />

            {ticketsLoading ? (
              <div className="panel-card">
                <LoadingSpinner label="Loading escalated student tickets..." />
              </div>
            ) : (
              <div className="tickets-list">
                {filteredTickets.map((ticket) => (
                  <article key={ticket.id} className="ticket-row-card">
                    <div className="ticket-row-top">
                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.6rem' }}>
                        <span className="ticket-id-code">{ticket.id}</span>
                        <span style={{ fontWeight: 700, fontSize: '1.02rem' }}>{ticket.subject}</span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span className={`ticket-status-pill ${getTicketStatusClass(ticket.status)}`}>
                          {ticket.status}
                        </span>
                        <select
                          aria-label={`Change status for ${ticket.id}`}
                          className="context-select"
                          style={{ width: 'auto', padding: '0.35rem 0.65rem', fontSize: '0.78rem' }}
                          value={ticket.status}
                          disabled={updatingStatusTicketId === ticket.id}
                          onChange={(e) => handleChangeStatus(ticket.id, e.target.value)}
                        >
                          <option value="Open">Open</option>
                          <option value="In Review">In Review</option>
                          <option value="Resolved">Resolved</option>
                        </select>
                      </div>
                    </div>

                    <div className="notice-meta-row">
                      <span>
                        Student: <strong>{ticket.studentEmail || 'student@university.edu'}</strong> &bull;{' '}
                        {ticket.department} &bull; Priority: <strong>{ticket.priority}</strong>
                      </span>
                      <span>
                        {ticket.courseContext} &bull; {ticket.createdAt}
                      </span>
                    </div>

                    <div style={{ fontSize: '0.87rem', color: 'var(--text-secondary)' }}>
                      Latest update: {ticket.lastUpdate}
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

                    <div
                      className="chat-input-bar"
                      style={{
                        padding: '0.75rem 0 0',
                        background: 'transparent',
                        borderTop: '1px solid var(--border-subtle)',
                      }}
                    >
                      <input
                        type="text"
                        className="chat-input"
                        placeholder={`Write an official reply for ${ticket.id}...`}
                        value={replyDrafts[ticket.id] || ''}
                        disabled={replyingTicketId === ticket.id}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({ ...prev, [ticket.id]: e.target.value }))
                        }
                        aria-label={`Reply to ticket ${ticket.id}`}
                      />
                      <button
                        type="button"
                        className="btn btn-primary"
                        style={{ padding: '0.62rem 1rem', fontSize: '0.84rem' }}
                        disabled={replyingTicketId === ticket.id}
                        onClick={() => handleSendReply(ticket.id)}
                      >
                        {replyingTicketId === ticket.id ? (
                          <LoadingSpinner inline size="sm" label="Sending..." />
                        ) : (
                          <>
                            <MessageSquareReply size={15} />
                            Send Reply
                          </>
                        )}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
