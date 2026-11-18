const API_BASE = '/api/v1';

export interface User {
  _id: string;
  name: string;
  email: string;
  role: 'volunteer' | 'admin';
  accountStatus: 'pending' | 'active' | 'suspended';
  centreId?: string;
  createdAt?: string;
}

export interface Subject {
  _id: string;
  name: string;
  grade: string;
  academicYear: string;
  templateVersion: string;
  status: string;
}

export interface Chapter {
  _id: string;
  subjectId: string | Subject;
  title: string;
  slug: string;
  order: number;
  isCourseLevel: boolean;
  status: string;
  stats?: {
    totalSections: number;
    approvedSections: number;
    inReviewSections: number;
  };
}

export interface Section {
  _id: string;
  chapterId: string | Chapter;
  title: string;
  slug: string;
  sectionType: string;
  order: number;
  required: boolean;
  templateConfig?: {
    description?: string;
    guidingQuestions?: string[];
    defaultTipTapJson?: any;
  };
  contribution?: {
    _id: string;
    workflowStatus: string;
    hasApprovedRevision: boolean;
    hasDraftRevision: boolean;
    author?: User;
  } | null;
  canEdit?: boolean;
}

export interface Revision {
  _id: string;
  contributionId: string;
  version: number;
  contentJson: any;
  plainTextIndex?: string;
  createdBy: User;
  isImmutable: boolean;
  submittedAt?: string;
  createdAt: string;
}

export interface Contribution {
  _id: string;
  sectionId: string | Section;
  authorId: User;
  collaboratorIds?: User[];
  currentDraftRevision?: Revision;
  currentApprovedRevision?: Revision;
  workflowStatus: 'draft' | 'submitted' | 'in_review' | 'changes_requested' | 'approved' | 'rejected' | 'withdrawn';
  createdAt: string;
  updatedAt: string;
}

export interface ExportItem {
  _id: string;
  requestedBy: User;
  subjectId: Subject;
  editionTitle: string;
  format: 'pdf' | 'docx';
  status: 'queued' | 'processing' | 'completed' | 'failed';
  manifest: Array<{
    chapterTitle: string;
    sectionTitle: string;
    version: number;
  }>;
  storageKey?: string;
  fileSizeBytes?: number;
  createdAt: string;
}

class ApiService {
  private token: string | null = null;

  constructor() {
    this.token = localStorage.getItem('teach_guide_token');
    this.syncCookie(this.token);
  }

  private syncCookie(token: string | null) {
    if (typeof document === 'undefined') return;
    if (token) {
      document.cookie = `teach_guide_token=${token}; path=/; max-age=604800; SameSite=Lax`;
      document.cookie = `token=${token}; path=/; max-age=604800; SameSite=Lax`;
    } else {
      document.cookie = 'teach_guide_token=; path=/; max-age=0; SameSite=Lax';
      document.cookie = 'token=; path=/; max-age=0; SameSite=Lax';
    }
  }

  setToken(token: string | null) {
    this.token = token;
    if (token) {
      localStorage.setItem('teach_guide_token', token);
    } else {
      localStorage.removeItem('teach_guide_token');
    }
    this.syncCookie(token);
  }

  getToken() {
    return this.token;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const headers: Record<string, string> = {
      ...(options.headers as Record<string, string>)
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    if (!(options.body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
    }

    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const errorMsg = data.error?.message || `Request failed with status ${response.status}`;
      const err = new Error(errorMsg) as any;
      err.code = data.error?.code || 'UNKNOWN_ERROR';
      err.status = response.status;
      err.details = data.error?.details;
      throw err;
    }

    return data;
  }

  // Auth
  async login(credentials: { email: string; password: string }) {
    const res = await this.request<{ user: User; token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials)
    });
    this.setToken(res.token);
    return res;
  }

  async register(data: {
    name: string;
    email: string;
    password: string;
    centreId?: string;
    requestedRole?: string;
    adminCode?: string;
  }) {
    const res = await this.request<{ user: User; token: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data)
    });
    this.setToken(res.token);
    return res;
  }

  async me() {
    return this.request<{ user: User }>('/auth/me');
  }

  logout() {
    this.setToken(null);
  }

  // Subjects & Pilot
  async getSubjects() {
    return this.request<{ subjects: Subject[] }>('/subjects');
  }

  async getSubjectById(id: string) {
    return this.request<{ subject: Subject; chapters: Chapter[] }>(`/subjects/${id}`);
  }

  async seedGrade10Pilot() {
    return this.request<{ message: string; subject: Subject; stats: any }>('/subjects/seed/grade10', {
      method: 'POST'
    });
  }

  // User Management (Admin only)
  async getUsers(filter?: { role?: string; accountStatus?: string }) {
    const params = new URLSearchParams();
    if (filter?.role) params.append('role', filter.role);
    if (filter?.accountStatus) params.append('accountStatus', filter.accountStatus);
    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request<{ users: User[] }>(`/users${query}`);
  }

  async updateUserStatus(id: string, status: 'active' | 'suspended') {
    return this.request<{ message: string; user: User }>(`/users/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
  }

  async updateUserRole(id: string, role: 'admin' | 'volunteer') {
    return this.request<{ message: string; user: User }>(`/users/${id}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role })
    });
  }

  // Chapters & Sections (Common Collaboration: Any active volunteer or admin)
  async getChapters(subjectId?: string) {
    const query = subjectId ? `?subjectId=${subjectId}` : '';
    return this.request<{ chapters: Chapter[] }>(`/chapters${query}`);
  }

  async getChaptersBySubjectId(subjectId: string) {
    return this.request<{ chapters: Chapter[] }>(`/subjects/${subjectId}/chapters`);
  }

  async getChapterById(id: string) {
    return this.request<{ chapter: Chapter; sections: Section[] }>(`/chapters/${id}`);
  }

  async getSectionsByChapterId(chapterId: string) {
    return this.request<{ sections: Section[] }>(`/chapters/${chapterId}/sections`);
  }

  async createChapter(data: { subjectId: string; title: string; slug: string; order?: number; isCourseLevel?: boolean }) {
    return this.request<{ chapter: Chapter }>('/chapters', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  async updateChapter(id: string, data: { title?: string; order?: number; status?: string }) {
    return this.request<{ chapter: Chapter }>(`/chapters/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data)
    });
  }

  async getSectionById(id: string) {
    return this.request<{ section: Section; chapter: Chapter; canEdit: boolean }>(`/sections/${id}`);
  }

  async createSection(data: {
    chapterId: string;
    title: string;
    slug: string;
    sectionType?: string;
    order?: number;
    required?: boolean;
    templateConfig?: any;
  }) {
    return this.request<{ section: Section }>('/sections', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  async updateSection(id: string, data: { title?: string; sectionType?: string; order?: number; required?: boolean }) {
    return this.request<{ section: Section }>(`/sections/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data)
    });
  }

  // Common Collaboration Contributions & Editor
  async getMyContributions() {
    return this.request<{ contributions: Contribution[] }>('/contributions/my');
  }

  async getSectionContributions(sectionId: string) {
    return this.request<{ contribution: Contribution; canEdit: boolean }>(`/sections/${sectionId}/contributions`);
  }

  async getContributionById(id: string) {
    return this.request<{ contribution: Contribution; canEdit: boolean }>(`/contributions/${id}`);
  }

  async updateDraft(id: string, data: { baseVersion: number; contentJson: any; mediaRefs?: string[] }) {
    return this.request<{ message: string; revision: Revision; workflowStatus: string }>(`/contributions/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data)
    });
  }

  async submitForReview(id: string) {
    return this.request<{ message: string; contribution: Contribution; submittedRevision: Revision }>(`/contributions/${id}/submit`, {
      method: 'POST'
    });
  }

  async getRevisionHistory(id: string) {
    return this.request<{ revisions: Revision[] }>(`/contributions/${id}/revisions`);
  }

  // Reviews
  async getReviewQueue() {
    return this.request<{ queue: any[] }>('/reviews/queue');
  }

  async approveContribution(id: string, comments: string) {
    return this.request<{ message: string; contribution: Contribution }>(`/contributions/${id}/approve`, {
      method: 'POST',
      body: JSON.stringify({ comments })
    });
  }

  async requestChanges(id: string, comments: string) {
    return this.request<{ message: string; contribution: Contribution }>(`/contributions/${id}/request-changes`, {
      method: 'POST',
      body: JSON.stringify({ comments })
    });
  }

  async rejectContribution(id: string, comments: string) {
    return this.request<{ message: string; contribution: Contribution }>(`/contributions/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify({ comments })
    });
  }

  // Media
  async uploadMedia(formData: FormData) {
    return this.request<{ media: any }>('/media/upload', {
      method: 'POST',
      body: formData
    });
  }

  // Publishing & Exports
  async getExports(subjectId?: string) {
    const query = subjectId ? `?subjectId=${subjectId}` : '';
    return this.request<{ exports: ExportItem[] }>(`/exports${query}`);
  }

  async createExport(data: { subjectId: string; format: 'pdf' | 'docx'; editionTitle?: string }) {
    return this.request<{ export: ExportItem; warnings: any[]; downloadUrl: string }>('/exports', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  async getCanonicalBookPreview(subjectId?: string, editionTitle?: string) {
    const params = new URLSearchParams();
    if (subjectId) params.append('subjectId', subjectId);
    if (editionTitle) params.append('editionTitle', editionTitle);
    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request<{ bookModel: any }>(`/exports/preview/canonical${query}`);
  }

  async downloadExport(exportId: string, filename?: string) {
    const headers: Record<string, string> = {};
    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }
    const response = await fetch(`${API_BASE}/exports/${exportId}/download`, {
      method: 'GET',
      headers
    });
    if (!response.ok) {
      throw new Error(`Download failed with status ${response.status}`);
    }
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || `export-${exportId}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  }
}


export const api = new ApiService();
