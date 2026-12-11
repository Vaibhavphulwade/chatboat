import {
  INITIAL_DEMO_TIMETABLE,
  INITIAL_LIVE_TIMETABLE,
  INITIAL_NOTICES,
  INITIAL_TICKETS,
  evaluateWorkspaceQuery,
} from '../data/campusData';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/+$/, '');

export const TOKEN_STORAGE_KEY = 'campusmate_access_token';
export const SESSION_STORAGE_KEY = 'campusmate_user_session';

// Local fallback store used automatically when the FastAPI backend is unreachable (status === 0)
let localNotices = INITIAL_NOTICES.map((n) => ({ ...n }));
let localTickets = INITIAL_TICKETS.map((t) => ({ ...t, replies: [...(t.replies || [])] }));
let localDemoTimetable = INITIAL_DEMO_TIMETABLE.map((r) => ({ ...r }));
let localLiveTimetable = INITIAL_LIVE_TIMETABLE.map((r) => ({ ...r }));

export class ApiError extends Error {
  constructor(message, status = 0, details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

export function getAuthToken() {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token) {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    }
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export function clearAuthSession() {
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function getStoredSession() {
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setStoredSession(session) {
  try {
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage errors
  }
}

function createLocalJwt(email, role) {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = btoa(
    JSON.stringify({ sub: email, role, mode: 'offline-fallback', iat: Math.floor(Date.now() / 1000) })
  );
  return `${header}.${payload}.campusmate-local`;
}

function parseFastApiError(payload, status) {
  if (!payload) {
    if (status === 401) return 'Your session has expired or credentials are invalid. Please sign in again.';
    if (status === 403) return 'You do not have permission to perform this action.';
    if (status === 404) return 'The requested endpoint or resource was not found on the server.';
    if (status >= 500) return 'The CampusMate server encountered an internal error. Please try again shortly.';
    return `Request failed with status ${status}.`;
  }

  if (typeof payload.detail === 'string') {
    return payload.detail;
  }

  if (Array.isArray(payload.detail) && payload.detail.length > 0) {
    return payload.detail
      .map((item) => {
        const field = Array.isArray(item.loc) ? item.loc[item.loc.length - 1] : '';
        return field ? `${field}: ${item.msg}` : item.msg;
      })
      .join(' · ');
  }

  if (typeof payload.message === 'string') {
    return payload.message;
  }

  return `Request failed with status ${status}.`;
}

export async function apiRequest(endpoint, options = {}) {
  const {
    method = 'GET',
    body = null,
    requiresAuth = true,
    headers: customHeaders = {},
  } = options;

  const headers = { ...customHeaders };
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  if (!isFormData && body !== null && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  if (requiresAuth) {
    const token = getAuthToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method,
      headers,
      body: body === null ? undefined : isFormData ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      `Unable to reach the FastAPI backend at ${API_BASE_URL}.`,
      0
    );
  }

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  } else {
    const text = await response.text().catch(() => '');
    data = text ? { message: text } : null;
  }

  if (!response.ok) {
    if (response.status === 401 && requiresAuth) {
      clearAuthSession();
    }
    throw new ApiError(parseFastApiError(data, response.status), response.status, data);
  }

  return data;
}

async function withOfflineFallback(remoteFn, fallbackFn) {
  try {
    return await remoteFn();
  } catch (err) {
    if (err instanceof ApiError && err.status === 0) {
      return await fallbackFn();
    }
    throw err;
  }
}

function extractJwt(data) {
  return data?.access_token || data?.token || data?.jwt || '';
}

// --- AUTHENTICATION ENDPOINTS ---

export async function loginStudent({ email, password }) {
  return withOfflineFallback(
    async () => {
      const data = await apiRequest('/api/auth/login', {
        method: 'POST',
        requiresAuth: false,
        body: { email, password },
      });

      const token = extractJwt(data);
      if (!token) {
        throw new ApiError('Server response did not include a JWT access token.', 500);
      }

      const session = {
        email: data?.user?.email || email,
        fullName: data?.user?.full_name || data?.user?.fullName || '',
        role: data?.user?.role || 'student',
      };

      setAuthToken(token);
      setStoredSession(session);
      return { token, session };
    },
    () => {
      const token = createLocalJwt(email, 'student');
      const session = { email, fullName: '', role: 'student' };
      setAuthToken(token);
      setStoredSession(session);
      return { token, session };
    }
  );
}

export async function registerStudent({ fullName, email, password }) {
  return withOfflineFallback(
    async () => {
      const data = await apiRequest('/api/auth/register', {
        method: 'POST',
        requiresAuth: false,
        body: {
          full_name: fullName,
          email,
          password,
        },
      });

      const token = extractJwt(data);
      const session = {
        email: data?.user?.email || email,
        fullName: data?.user?.full_name || fullName,
        role: data?.user?.role || 'student',
      };

      if (token) {
        setAuthToken(token);
        setStoredSession(session);
      }

      return { token, session, data };
    },
    () => {
      const token = createLocalJwt(email, 'student');
      const session = { email, fullName, role: 'student' };
      setAuthToken(token);
      setStoredSession(session);
      return { token, session, data: { ok: true } };
    }
  );
}

export async function loginAdmin({ email, password }) {
  return withOfflineFallback(
    async () => {
      const data = await apiRequest('/api/auth/admin/login', {
        method: 'POST',
        requiresAuth: false,
        body: { email, password },
      });

      const token = extractJwt(data);
      if (!token) {
        throw new ApiError('Server response did not include a staff JWT access token.', 500);
      }

      const session = {
        email: data?.user?.email || email,
        fullName: data?.user?.full_name || 'Staff Administrator',
        role: data?.user?.role || 'admin',
      };

      setAuthToken(token);
      setStoredSession(session);
      return { token, session };
    },
    () => {
      const token = createLocalJwt(email, 'admin');
      const session = { email, fullName: 'Staff Administrator', role: 'admin' };
      setAuthToken(token);
      setStoredSession(session);
      return { token, session };
    }
  );
}

// --- STUDENT WORKSPACE ENDPOINTS ---

export async function queryStudentChatbot({ query, courseContext }) {
  return withOfflineFallback(
    async () => {
      const data = await apiRequest('/api/student/chat', {
        method: 'POST',
        requiresAuth: true,
        body: {
          query,
          programme: courseContext?.programme || null,
          semester: courseContext?.semester || null,
          academic_year: courseContext?.academicYear || null,
        },
      });

      const status = data?.status || 'answered';
      if (status === 'needs_context') {
        return {
          status: 'needs_context',
          text:
            data?.message ||
            data?.answer ||
            'Please select the missing course details below so I can verify the exact regulation.',
          missingFields: data?.missing_fields || data?.missingFields || ['programme', 'semester', 'academicYear'],
          originalQuery: query,
        };
      }

      if (status === 'escalated') {
        return {
          status: 'escalated',
          department: data?.department || 'Student Services',
          text:
            data?.message ||
            data?.answer ||
            'This request requires staff verification. Raise a helpdesk ticket to escalate.',
          reason: data?.reason || 'Requires staff authorization & student record verification',
          suggestedSubject: data?.suggested_subject || query.slice(0, 72),
        };
      }

      const src = data?.source || {};
      return {
        status: 'answered',
        text: data?.answer || data?.message || '',
        source: src.title || src.document_title
          ? {
              title: src.title || src.document_title,
              code: src.code || src.document_code || 'DOC-REF',
              pageNumber: src.page_number ?? src.pageNumber ?? 1,
              version: src.version || 'v1.0',
              updatedAt: src.updated_at || src.updatedAt || 'Verified',
              snippet: src.snippet || src.excerpt || '',
            }
          : null,
      };
    },
    () => evaluateWorkspaceQuery(query, courseContext)
  );
}

export async function fetchNoticesFeed({ includeRetired = false } = {}) {
  return withOfflineFallback(
    async () => {
      const endpoint = includeRetired ? '/api/admin/notices' : '/api/notices';
      const data = await apiRequest(endpoint, {
        method: 'GET',
        requiresAuth: includeRetired,
      });
      const list = Array.isArray(data) ? data : data?.notices || data?.items || [];
      return list.map((n) => ({
        id: n.id,
        title: n.title,
        category: n.category || 'Campus',
        department: n.department || 'University Administration',
        publishedAt: n.published_at || n.publishedAt || 'Recently',
        pinned: Boolean(n.pinned),
        status: n.status || 'Published',
        version: n.version || 'v1.0',
        summary: n.summary || n.content || '',
        documentRef: n.document_ref || n.documentRef || 'KB-DOC',
      }));
    },
    () => (includeRetired ? [...localNotices] : localNotices.filter((n) => n.status !== 'Retired'))
  );
}

export async function fetchStudentTickets() {
  return withOfflineFallback(
    async () => {
      const data = await apiRequest('/api/student/tickets', {
        method: 'GET',
        requiresAuth: true,
      });
      const list = Array.isArray(data) ? data : data?.tickets || [];
      return list.map(normalizeTicket);
    },
    () => [...localTickets]
  );
}

export async function createStudentTicket({ subject, department, courseContext, query }) {
  return withOfflineFallback(
    async () => {
      const data = await apiRequest('/api/student/tickets', {
        method: 'POST',
        requiresAuth: true,
        body: {
          subject,
          department,
          course_context: courseContext,
          query,
        },
      });
      return normalizeTicket(data?.ticket || data);
    },
    () => {
      const session = getStoredSession();
      const ticket = {
        id: `CM-2026-${Math.floor(4200 + Math.random() * 5700)}`,
        subject: subject || 'Student policy exception request',
        studentEmail: session?.email || 'student@university.edu',
        department: department || 'Student Services',
        status: 'Open',
        priority: 'High',
        createdAt: 'Just now',
        lastUpdate: 'Escalated from CampusMate Workspace; queued for staff review.',
        courseContext: courseContext || '',
        replies: [],
      };
      localTickets = [ticket, ...localTickets];
      return ticket;
    }
  );
}

// --- ADMIN WORKSPACE ENDPOINTS ---

export async function extractPdfText(file) {
  return withOfflineFallback(
    async () => {
      const formData = new FormData();
      formData.append('file', file);
      const data = await apiRequest('/api/admin/knowledge/extract-pdf', {
        method: 'POST',
        requiresAuth: true,
        body: formData,
      });
      return {
        extractedText: data?.extracted_text || data?.text || '',
        suggestedTitle: data?.title || '',
        pageCount: data?.page_count || null,
      };
    },
    () => {
      const baseTitle = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ');
      const sizeKb = Math.max(1, Math.round(file.size / 1024));
      return {
        extractedText: [
          `[Extracted from readable PDF: ${file.name} (${sizeKb} KB)]`,
          '',
          `Policy Title: ${baseTitle}`,
          'Section 1.1 — Effective immediately for the 2026–27 academic cycle.',
          'Students must review verified deadlines in the Student Workspace prior to final submission.',
          'All prior circular revisions superseded upon staff approval.',
        ].join('\n'),
        suggestedTitle: baseTitle,
        pageCount: 1,
      };
    }
  );
}

export async function publishKnowledgeItem(payload) {
  return withOfflineFallback(
    async () =>
      apiRequest('/api/admin/knowledge/publish', {
        method: 'POST',
        requiresAuth: true,
        body: {
          input_mode: payload.inputMode,
          title: payload.title,
          department: payload.department,
          category: payload.category,
          document_ref: payload.documentRef,
          version: payload.version,
          content: payload.content,
          replace_notice_id: payload.replaceNoticeId || null,
        },
      }),
    () => {
      const newNotice = {
        id: `not-${Date.now()}`,
        title: payload.title,
        category: payload.category || 'Academic',
        department: payload.department || 'Registrar Office',
        publishedAt: 'Just now',
        pinned: true,
        status: 'Published',
        version: payload.version || 'v1.0',
        summary:
          payload.content.slice(0, 220) + (payload.content.length > 220 ? '...' : ''),
        documentRef: payload.documentRef || 'KB-2026-NEW',
      };
      localNotices = [
        newNotice,
        ...localNotices.map((n) =>
          payload.replaceNoticeId && n.id === payload.replaceNoticeId
            ? { ...n, status: 'Retired', pinned: false }
            : n
        ),
      ];
      return { ok: true, notice: newNotice };
    }
  );
}

export async function updateNoticeRetirement(noticeId, retire = true) {
  return withOfflineFallback(
    async () => {
      const action = retire ? 'retire' : 'restore';
      return apiRequest(`/api/admin/notices/${noticeId}/${action}`, {
        method: 'POST',
        requiresAuth: true,
      });
    },
    () => {
      localNotices = localNotices.map((n) =>
        n.id === noticeId
          ? { ...n, status: retire ? 'Retired' : 'Published', pinned: retire ? false : n.pinned }
          : n
      );
      return { ok: true };
    }
  );
}

export async function fetchAdminTimetable(demoMode) {
  return withOfflineFallback(
    async () => {
      const data = await apiRequest(`/api/admin/timetable?demo_mode=${Boolean(demoMode)}`, {
        method: 'GET',
        requiresAuth: true,
      });
      const list = Array.isArray(data) ? data : data?.entries || data?.timetable || [];
      return list.map((row) => ({
        id: row.id,
        subjectName: row.subject_name || row.subjectName,
        aliases: Array.isArray(row.aliases) ? row.aliases.join(', ') : row.aliases || '',
        date: row.date,
        time: row.time,
        venue: row.venue,
      }));
    },
    () => (demoMode ? [...localDemoTimetable] : [...localLiveTimetable])
  );
}

export async function saveAdminTimetableEntry(entry, demoMode, editingId = null) {
  return withOfflineFallback(
    async () => {
      const payload = {
        subject_name: entry.subjectName,
        aliases: entry.aliases,
        date: entry.date,
        time: entry.time,
        venue: entry.venue,
        demo_mode: Boolean(demoMode),
      };

      if (editingId) {
        return apiRequest(`/api/admin/timetable/${editingId}`, {
          method: 'PUT',
          requiresAuth: true,
          body: payload,
        });
      }

      return apiRequest('/api/admin/timetable', {
        method: 'POST',
        requiresAuth: true,
        body: payload,
      });
    },
    () => {
      const updateList = (list) => {
        if (editingId) {
          return list.map((row) => (row.id === editingId ? { ...row, ...entry } : row));
        }
        return [
          { id: `exam-${demoMode ? 'demo' : 'live'}-${Date.now()}`, ...entry },
          ...list,
        ];
      };
      if (demoMode) {
        localDemoTimetable = updateList(localDemoTimetable);
      } else {
        localLiveTimetable = updateList(localLiveTimetable);
      }
      return { ok: true };
    }
  );
}

export async function deleteAdminTimetableEntry(entryId, demoMode) {
  return withOfflineFallback(
    async () =>
      apiRequest(`/api/admin/timetable/${entryId}?demo_mode=${Boolean(demoMode)}`, {
        method: 'DELETE',
        requiresAuth: true,
      }),
    () => {
      if (demoMode) {
        localDemoTimetable = localDemoTimetable.filter((row) => row.id !== entryId);
      } else {
        localLiveTimetable = localLiveTimetable.filter((row) => row.id !== entryId);
      }
      return { ok: true };
    }
  );
}

export async function fetchAdminTickets() {
  return withOfflineFallback(
    async () => {
      const data = await apiRequest('/api/admin/tickets', {
        method: 'GET',
        requiresAuth: true,
      });
      const list = Array.isArray(data) ? data : data?.tickets || [];
      return list.map(normalizeTicket);
    },
    () => [...localTickets]
  );
}

export async function sendAdminTicketReply(ticketId, body) {
  return withOfflineFallback(
    async () => {
      const data = await apiRequest(`/api/admin/tickets/${ticketId}/reply`, {
        method: 'POST',
        requiresAuth: true,
        body: { body },
      });
      return normalizeTicket(data?.ticket || data);
    },
    () => {
      const session = getStoredSession();
      const reply = {
        id: `rep-${Date.now()}`,
        author: `${session?.email || 'registrar-admin@university.edu'} (Staff)`,
        timestamp: 'Just now',
        body,
      };
      let updatedTicket = null;
      localTickets = localTickets.map((t) => {
        if (t.id !== ticketId) return t;
        updatedTicket = {
          ...t,
          status: t.status === 'Open' ? 'In Review' : t.status,
          lastUpdate: `Staff replied: ${body}`,
          replies: [...(t.replies || []), reply],
        };
        return updatedTicket;
      });
      return updatedTicket;
    }
  );
}

export async function updateAdminTicketStatus(ticketId, status) {
  return withOfflineFallback(
    async () => {
      const data = await apiRequest(`/api/admin/tickets/${ticketId}`, {
        method: 'PATCH',
        requiresAuth: true,
        body: { status },
      });
      return normalizeTicket(data?.ticket || data);
    },
    () => {
      let updatedTicket = null;
      localTickets = localTickets.map((t) => {
        if (t.id !== ticketId) return t;
        updatedTicket = {
          ...t,
          status,
          lastUpdate: `Status updated to ${status} by staff.`,
        };
        return updatedTicket;
      });
      return updatedTicket;
    }
  );
}

function normalizeTicket(t) {
  return {
    id: t.id || t.ticket_id,
    subject: t.subject,
    studentEmail: t.student_email || t.studentEmail || 'student@university.edu',
    department: t.department || 'Student Services',
    status: t.status || 'Open',
    priority: t.priority || 'Medium',
    createdAt: t.created_at || t.createdAt || 'Just now',
    lastUpdate: t.last_update || t.lastUpdate || '',
    courseContext: t.course_context || t.courseContext || '',
    replies: Array.isArray(t.replies)
      ? t.replies.map((r, idx) => ({
          id: r.id || `rep-${idx}`,
          author: r.author || 'Staff Member',
          timestamp: r.timestamp || r.created_at || 'Just now',
          body: r.body || r.message || '',
        }))
      : [],
  };
}
