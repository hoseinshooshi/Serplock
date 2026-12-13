/**
 * Workspace Context - Global State & Data Synchronization
 */
import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import {
  Project,
  Task,
  Keyword,
  ContentBrief,
  AuditFinding,
  PageItem,
  ResearchNote,
  Opportunity,
  InternalLink,
  Experiment,
  Competitor,
  PerformanceDay,
  ChecklistTemplate,
  TopicNode,
  ChangeRequest,
  VisualAsset,
  WebsitePage,
  WebsiteComponent,
  DesignSystemRule,
  QARecord,
  ReleaseRecord,
  TaskStatus,
  ChangeRequestStatus,
  WebsiteImprovementIdea,
  WebExperienceActivityItem,
} from '../types/seo.ts';
import {
  loadUserDataFromFirestore,
  saveLocalState,
  persistEntityToFirestore,
  deleteEntityFromFirestore,
  getDefaultWorkspaceState,
  WorkspaceState,
} from '../services/storage.ts';
import { initAuth, googleSignIn, logout as authLogout, guestSignIn } from '../services/auth.ts';

export type NavigationRoute =
  | 'dashboard'
  | 'projects'
  | 'tasks'
  | 'keywords'
  | 'content'
  | 'topical-map'
  | 'audit'
  | 'pages'
  | 'research'
  | 'opportunities'
  | 'internal-linking'
  | 'experiments'
  | 'competitors'
  | 'performance'
  | 'search-console'
  | 'image-studio'
  | 'templates'
  | 'settings'
  | 'web-experience'
  | 'seo-tools'
  | 'seo-tool-technical'
  | 'seo-tool-performance'
  | 'seo-tool-keywords'
  | 'seo-tool-content'
  | 'seo-tool-visibility'
  | 'seo-tool-linking'
  | 'seo-tool-competitors';

export type ImageStudioTool = 'overview' | 'remove-bg' | 'upscale' | 'webp';

export type WebExperienceSubTab =
  | 'overview'
  | 'backlog'
  | 'change-requests'
  | 'visual-assets'
  | 'pages-components'
  | 'brand-design-system'
  | 'qa-releases'
  | 'seo-pipeline';

interface WorkspaceContextType {
  // Auth & User
  user: User | null;
  isLoadingAuth: boolean;
  driveAccessToken: string | null;
  loginWithGoogle: () => Promise<void>;
  loginAsGuest: () => Promise<void>;
  logout: () => Promise<void>;

  // Internationalization
  language: 'en' | 'fa';
  setLanguage: (lang: 'en' | 'fa') => void;
  isRtl: boolean;

  // Navigation
  activeRoute: NavigationRoute;
  setActiveRoute: (route: NavigationRoute, subTab?: WebExperienceSubTab) => void;
  webExpSubTab: WebExperienceSubTab;
  setWebExpSubTab: (tab: WebExperienceSubTab) => void;
  imageStudioTool: ImageStudioTool;
  setImageStudioTool: (tool: ImageStudioTool) => void;

  // Active Project
  projects: Project[];
  activeProjectId: string;
  activeProject: Project | undefined;
  setActiveProjectId: (id: string) => void;
  saveProject: (project: Partial<Project> & { id?: string }) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;

  // Data Arrays (scoped to active project or global)
  tasks: Task[];
  keywords: Keyword[];
  pages: PageItem[];
  contentBriefs: ContentBrief[];
  auditFindings: AuditFinding[];
  researchNotes: ResearchNote[];
  opportunities: Opportunity[];
  internalLinks: InternalLink[];
  experiments: Experiment[];
  competitors: Competitor[];
  performance: PerformanceDay[];
  checklistTemplates: ChecklistTemplate[];
  topicNodes: TopicNode[];

  // Website Experience Data
  changeRequests: ChangeRequest[];
  visualAssets: VisualAsset[];
  websitePages: WebsitePage[];
  websiteComponents: WebsiteComponent[];
  designRules: DesignSystemRule[];
  qaRecords: QARecord[];
  releases: ReleaseRecord[];
  improvementIdeas: WebsiteImprovementIdea[];
  webActivities: WebExperienceActivityItem[];

  // Mutators
  saveTask: (task: Partial<Task> & { id?: string }) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  toggleTaskChecklistItem: (taskId: string, itemId: string) => Promise<void>;
  applyChecklistTemplateToTask: (taskId: string, templateId: string) => Promise<void>;

  saveKeyword: (keyword: Partial<Keyword> & { id?: string }) => Promise<void>;
  deleteKeyword: (id: string) => Promise<void>;
  importKeywords: (newKeywords: Partial<Keyword>[]) => Promise<number>;

  saveContentBrief: (brief: Partial<ContentBrief> & { id?: string }) => Promise<void>;
  deleteContentBrief: (id: string) => Promise<void>;

  saveAuditFinding: (finding: Partial<AuditFinding> & { id?: string }) => Promise<void>;
  deleteAuditFinding: (id: string) => Promise<void>;
  convertAuditFindingToTask: (findingId: string) => Promise<string>;

  savePageItem: (page: Partial<PageItem> & { id?: string }) => Promise<void>;
  deletePageItem: (id: string) => Promise<void>;
  importPages: (newPages: Partial<PageItem>[]) => Promise<number>;

  saveResearchNote: (note: Partial<ResearchNote> & { id?: string }) => Promise<void>;
  deleteResearchNote: (id: string) => Promise<void>;

  saveOpportunity: (opp: Partial<Opportunity> & { id?: string }) => Promise<void>;
  deleteOpportunity: (id: string) => Promise<void>;
  convertOpportunityToTask: (oppId: string) => Promise<string>;

  saveInternalLink: (link: Partial<InternalLink> & { id?: string }) => Promise<void>;
  deleteInternalLink: (id: string) => Promise<void>;

  saveExperiment: (exp: Partial<Experiment> & { id?: string }) => Promise<void>;
  deleteExperiment: (id: string) => Promise<void>;

  saveCompetitor: (comp: Partial<Competitor> & { id?: string }) => Promise<void>;
  deleteCompetitor: (id: string) => Promise<void>;

  saveTopicNodes: (nodes: TopicNode[]) => Promise<void>;

  // Website Experience Mutators
  saveChangeRequest: (req: Partial<ChangeRequest> & { id?: string }) => Promise<void>;
  deleteChangeRequest: (id: string) => Promise<void>;
  updateChangeRequestStatus: (id: string, status: ChangeRequestStatus, note?: string) => Promise<void>;

  saveVisualAsset: (asset: Partial<VisualAsset> & { id?: string }) => Promise<void>;
  deleteVisualAsset: (id: string) => Promise<void>;
  addVisualAssetVersion: (assetId: string, url: string, notes?: string, extra?: { dimensions?: string; fileSize?: string; tabletUrl?: string; mobileUrl?: string }) => Promise<void>;

  saveWebsitePage: (page: Partial<WebsitePage> & { id?: string }) => Promise<void>;
  deleteWebsitePage: (id: string) => Promise<void>;

  saveWebsiteComponent: (comp: Partial<WebsiteComponent> & { id?: string }) => Promise<void>;
  deleteWebsiteComponent: (id: string) => Promise<void>;

  saveDesignRule: (rule: Partial<DesignSystemRule> & { id?: string }) => Promise<void>;
  deleteDesignRule: (id: string) => Promise<void>;

  saveQARecord: (qa: Partial<QARecord> & { id?: string }) => Promise<void>;
  deleteQARecord: (id: string) => Promise<void>;
  createFollowUpTaskFromQA: (qaId: string) => Promise<string>;

  saveRelease: (rel: Partial<ReleaseRecord> & { id?: string }) => Promise<void>;
  deleteRelease: (id: string) => Promise<void>;

  saveImprovementIdea: (idea: Partial<WebsiteImprovementIdea> & { id?: string }) => Promise<void>;
  deleteImprovementIdea: (id: string) => Promise<void>;
  convertIdeaToChangeRequest: (ideaId: string) => Promise<string>;
  addWebExpActivity: (activity: Omit<WebExperienceActivityItem, 'id' | 'timestamp'>) => void;

  // Modals
  isQuickCreateOpen: boolean;
  quickCreateType: 'task' | 'keyword' | 'brief' | 'audit' | 'opportunity' | 'note' | 'change-request' | 'asset';
  openQuickCreate: (type?: 'task' | 'keyword' | 'brief' | 'audit' | 'opportunity' | 'note' | 'change-request' | 'asset') => void;
  closeQuickCreate: () => void;

  isGlobalSearchOpen: boolean;
  openGlobalSearch: () => void;
  closeGlobalSearch: () => void;

  isDriveExportOpen: boolean;
  driveExportData: { title: string; content: string; mimeType: string } | null;
  openDriveExport: (data: { title: string; content: string; mimeType: string }) => void;
  closeDriveExport: () => void;

  isAuthModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;

  resetToDemoData: () => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextType | undefined>(undefined);

export const WorkspaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [driveAccessToken, setDriveAccessToken] = useState<string | null>(null);

  const [language, setLanguageState] = useState<'en' | 'fa'>('en');
  const [activeRoute, setActiveRouteState] = useState<NavigationRoute>('dashboard');
  const [webExpSubTab, setWebExpSubTab] = useState<WebExperienceSubTab>('overview');
  const [imageStudioTool, setImageStudioTool] = useState<ImageStudioTool>('overview');

  // Modals
  const [isQuickCreateOpen, setIsQuickCreateOpen] = useState(false);
  const [quickCreateType, setQuickCreateType] = useState<'task' | 'keyword' | 'brief' | 'audit' | 'opportunity' | 'note' | 'change-request' | 'asset'>('task');
  const [isGlobalSearchOpen, setIsGlobalSearchOpen] = useState(false);
  const [isDriveExportOpen, setIsDriveExportOpen] = useState(false);
  const [driveExportData, setDriveExportData] = useState<{ title: string; content: string; mimeType: string } | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  // Entities state
  const [workspace, setWorkspace] = useState<WorkspaceState>(() => getDefaultWorkspaceState('demo-user'));

  const setLanguage = (lang: 'en' | 'fa') => {
    setLanguageState(lang);
    document.documentElement.setAttribute('dir', lang === 'fa' ? 'rtl' : 'ltr');
    document.documentElement.setAttribute('lang', lang);
  };

  const isRtl = language === 'fa';

  const setActiveRoute = (route: NavigationRoute, subTab?: WebExperienceSubTab) => {
    setActiveRouteState(route);
    if (subTab) {
      setWebExpSubTab(subTab);
    }
  };

  // Initialize auth listener
  useEffect(() => {
    const unsubscribe = initAuth(
      (currentUser, token) => {
        setUser(currentUser);
        setDriveAccessToken(token);
        setIsLoadingAuth(false);
        // Load data from Firestore
        loadUserDataFromFirestore(currentUser.uid).then(state => {
          setWorkspace(state);
        });
      },
      () => {
        setUser(null);
        setDriveAccessToken(null);
        setIsLoadingAuth(false);
        // Load demo local state
        const demoState = loadUserDataFromFirestore('demo-user');
        demoState.then(state => setWorkspace(state));
      }
    );

    return () => unsubscribe();
  }, []);

  const loginWithGoogle = async () => {
    try {
      const res = await googleSignIn();
      if (res) {
        setUser(res.user);
        setDriveAccessToken(res.accessToken);
        setIsAuthModalOpen(false);
        const data = await loadUserDataFromFirestore(res.user.uid);
        setWorkspace(data);
      }
    } catch (err) {
      console.error('Google sign in error:', err);
      throw err;
    }
  };

  const loginAsGuest = async () => {
    try {
      const guest = await guestSignIn();
      if (guest) {
        setUser(guest);
      }
      setIsAuthModalOpen(false);
    } catch (err) {
      console.warn('Guest sign in fallback:', err);
      setIsAuthModalOpen(false);
    }
  };

  const logout = async () => {
    await authLogout();
    setUser(null);
    setDriveAccessToken(null);
    setWorkspace(getDefaultWorkspaceState('demo-user'));
  };

  const currentUserId = user?.uid || 'demo-user';
  const activeProject = workspace.projects.find(p => p.id === workspace.activeProjectId) || workspace.projects[0];

  const updateAndPersist = (updater: (prev: WorkspaceState) => WorkspaceState) => {
    setWorkspace(prev => {
      const next = updater(prev);
      saveLocalState(currentUserId, next);
      return next;
    });
  };

  // Projects
  const setActiveProjectId = (id: string) => {
    updateAndPersist(prev => ({ ...prev, activeProjectId: id }));
  };

  const saveProject = async (projData: Partial<Project> & { id?: string }) => {
    const id = projData.id || `proj-${Date.now()}`;
    const now = new Date().toISOString();
    const newProj: Project = {
      id,
      userId: currentUserId,
      name: projData.name || 'New SEO Project',
      domain: projData.domain || 'example.com',
      description: projData.description || '',
      projectType: projData.projectType || 'ecommerce',
      primaryMarket: projData.primaryMarket || 'Global',
      targetLanguage: projData.targetLanguage || 'English',
      goals: projData.goals || '',
      targetAudience: projData.targetAudience || '',
      competitors: projData.competitors || '',
      status: projData.status || 'active',
      startDate: projData.startDate || now.slice(0, 10),
      reviewDate: projData.reviewDate || '',
      createdAt: projData.createdAt || now,
      updatedAt: now,
    };

    updateAndPersist(prev => {
      const exists = prev.projects.some(p => p.id === id);
      const projects = exists
        ? prev.projects.map(p => (p.id === id ? newProj : p))
        : [...prev.projects, newProj];
      return { ...prev, projects, activeProjectId: id };
    });

    await persistEntityToFirestore(currentUserId, id, 'metadata', id, newProj);
  };

  const deleteProject = async (id: string) => {
    updateAndPersist(prev => {
      const remaining = prev.projects.filter(p => p.id !== id);
      const activeProjectId = remaining.length > 0 ? remaining[0].id : '';
      return { ...prev, projects: remaining, activeProjectId };
    });
  };

  // Tasks
  const saveTask = async (taskData: Partial<Task> & { id?: string }) => {
    const id = taskData.id || `task-${Date.now()}`;
    const now = new Date().toISOString();
    const task: Task = {
      id,
      userId: currentUserId,
      projectId: taskData.projectId || workspace.activeProjectId,
      title: taskData.title || 'Untitled Task',
      description: taskData.description || '',
      category: taskData.category || 'General SEO',
      relatedUrl: taskData.relatedUrl,
      relatedKeyword: taskData.relatedKeyword,
      status: taskData.status || 'To Do',
      priority: taskData.priority || 'Medium',
      assignee: taskData.assignee || '',
      startDate: taskData.startDate,
      dueDate: taskData.dueDate,
      estimatedEffort: taskData.estimatedEffort,
      actualEffort: taskData.actualEffort,
      dependencies: taskData.dependencies,
      checklist: taskData.checklist || [],
      createdAt: taskData.createdAt || now,
      updatedAt: now,
    };

    updateAndPersist(prev => {
      const exists = prev.tasks.some(t => t.id === id);
      const tasks = exists ? prev.tasks.map(t => (t.id === id ? task : t)) : [task, ...prev.tasks];
      return { ...prev, tasks };
    });

    await persistEntityToFirestore(currentUserId, task.projectId, 'tasks', id, task);
  };

  const deleteTask = async (id: string) => {
    const task = workspace.tasks.find(t => t.id === id);
    if (!task) return;
    updateAndPersist(prev => ({ ...prev, tasks: prev.tasks.filter(t => t.id !== id) }));
    await deleteEntityFromFirestore(currentUserId, task.projectId, 'tasks', id);
  };

  const toggleTaskChecklistItem = async (taskId: string, itemId: string) => {
    const task = workspace.tasks.find(t => t.id === taskId);
    if (!task) return;
    const updatedChecklist = task.checklist.map(item =>
      item.id === itemId ? { ...item, completed: !item.completed, completedAt: !item.completed ? new Date().toISOString() : undefined } : item
    );
    await saveTask({ ...task, checklist: updatedChecklist });
  };

  const applyChecklistTemplateToTask = async (taskId: string, templateId: string) => {
    const task = workspace.tasks.find(t => t.id === taskId);
    const tmpl = workspace.checklistTemplates.find(t => t.id === templateId);
    if (!task || !tmpl) return;

    const newItems = tmpl.items.map((it, idx) => ({
      id: `tmpl-item-${Date.now()}-${idx}`,
      text: it.title,
      completed: false,
      required: it.required,
    }));

    await saveTask({
      ...task,
      checklist: [...task.checklist, ...newItems],
    });
  };

  // Keywords
  const saveKeyword = async (kwData: Partial<Keyword> & { id?: string }) => {
    const id = kwData.id || `kw-${Date.now()}`;
    const keyword: Keyword = {
      id,
      userId: currentUserId,
      projectId: kwData.projectId || workspace.activeProjectId,
      keyword: kwData.keyword || '',
      searchIntent: kwData.searchIntent || 'Informational',
      topicCluster: kwData.topicCluster || 'General',
      parentTopic: kwData.parentTopic,
      role: kwData.role || 'Primary',
      searchVolume: Number(kwData.searchVolume) || 0,
      keywordDifficulty: Number(kwData.keywordDifficulty) || 0,
      cpc: Number(kwData.cpc) || 0,
      country: kwData.country || 'Iran',
      language: kwData.language || 'Persian',
      targetUrl: kwData.targetUrl,
      currentRankingUrl: kwData.currentRankingUrl,
      priority: kwData.priority || 'Medium',
      researchStatus: kwData.researchStatus || 'Identified',
      dataSource: kwData.dataSource || 'Manual Entry',
      dateCollected: kwData.dateCollected || new Date().toISOString().slice(0, 10),
      notes: kwData.notes,
    };

    updateAndPersist(prev => {
      const exists = prev.keywords.some(k => k.id === id);
      const keywords = exists ? prev.keywords.map(k => (k.id === id ? keyword : k)) : [keyword, ...prev.keywords];
      return { ...prev, keywords };
    });

    await persistEntityToFirestore(currentUserId, keyword.projectId, 'keywords', id, keyword);
  };

  const deleteKeyword = async (id: string) => {
    const kw = workspace.keywords.find(k => k.id === id);
    if (!kw) return;
    updateAndPersist(prev => ({ ...prev, keywords: prev.keywords.filter(k => k.id !== id) }));
    await deleteEntityFromFirestore(currentUserId, kw.projectId, 'keywords', id);
  };

  const importKeywords = async (newKeywords: Partial<Keyword>[]): Promise<number> => {
    let count = 0;
    for (const item of newKeywords) {
      if (item.keyword) {
        await saveKeyword(item);
        count++;
      }
    }
    return count;
  };

  // Content Briefs
  const saveContentBrief = async (briefData: Partial<ContentBrief> & { id?: string }) => {
    const id = briefData.id || `brief-${Date.now()}`;
    const now = new Date().toISOString();
    const brief: ContentBrief = {
      id,
      userId: currentUserId,
      projectId: briefData.projectId || workspace.activeProjectId,
      title: briefData.title || 'Untitled Brief',
      contentType: briefData.contentType || 'Article',
      primaryKeyword: briefData.primaryKeyword || '',
      secondaryKeywords: briefData.secondaryKeywords || '',
      topicCluster: briefData.topicCluster || 'General',
      searchIntent: briefData.searchIntent || 'Informational',
      targetUrl: briefData.targetUrl || '',
      existingUrl: briefData.existingUrl,
      contentAction: briefData.contentAction || 'Create',
      writer: briefData.writer,
      reviewer: briefData.reviewer,
      status: briefData.status || 'Brief Ready',
      priority: briefData.priority || 'Medium',
      dueDate: briefData.dueDate,
      publicationDate: briefData.publicationDate,
      lastReviewedDate: briefData.lastReviewedDate,
      outline: briefData.outline || '',
      questionsToAnswer: briefData.questionsToAnswer || '',
      keyEntities: briefData.keyEntities,
      internalLinkSuggestions: briefData.internalLinkSuggestions || '',
      editorialNotes: briefData.editorialNotes || '',
      sources: briefData.sources,
      createdAt: briefData.createdAt || now,
    };

    updateAndPersist(prev => {
      const exists = prev.contentBriefs.some(b => b.id === id);
      const contentBriefs = exists ? prev.contentBriefs.map(b => (b.id === id ? brief : b)) : [brief, ...prev.contentBriefs];
      return { ...prev, contentBriefs };
    });

    await persistEntityToFirestore(currentUserId, brief.projectId, 'contents', id, brief);
  };

  const deleteContentBrief = async (id: string) => {
    const item = workspace.contentBriefs.find(b => b.id === id);
    if (!item) return;
    updateAndPersist(prev => ({ ...prev, contentBriefs: prev.contentBriefs.filter(b => b.id !== id) }));
    await deleteEntityFromFirestore(currentUserId, item.projectId, 'contents', id);
  };

  // Audit Findings
  const saveAuditFinding = async (findingData: Partial<AuditFinding> & { id?: string }) => {
    const id = findingData.id || `audit-${Date.now()}`;
    const now = new Date().toISOString();
    const finding: AuditFinding = {
      id,
      userId: currentUserId,
      projectId: findingData.projectId || workspace.activeProjectId,
      title: findingData.title || 'Audit Issue',
      category: findingData.category || 'Crawlability',
      severity: findingData.severity || 'Medium',
      status: findingData.status || 'Observed',
      affectedUrl: findingData.affectedUrl || '',
      evidence: findingData.evidence || '',
      recommendedFix: findingData.recommendedFix || '',
      effort: findingData.effort || 'Medium',
      confidence: findingData.confidence || 'High',
      responsiblePerson: findingData.responsiblePerson,
      verificationStatus: findingData.verificationStatus,
      convertedTaskId: findingData.convertedTaskId,
      createdAt: findingData.createdAt || now,
    };

    updateAndPersist(prev => {
      const exists = prev.auditFindings.some(a => a.id === id);
      const auditFindings = exists ? prev.auditFindings.map(a => (a.id === id ? finding : a)) : [finding, ...prev.auditFindings];
      return { ...prev, auditFindings };
    });

    await persistEntityToFirestore(currentUserId, finding.projectId, 'audits', id, finding);
  };

  const deleteAuditFinding = async (id: string) => {
    const item = workspace.auditFindings.find(a => a.id === id);
    if (!item) return;
    updateAndPersist(prev => ({ ...prev, auditFindings: prev.auditFindings.filter(a => a.id !== id) }));
    await deleteEntityFromFirestore(currentUserId, item.projectId, 'audits', id);
  };

  const convertAuditFindingToTask = async (findingId: string): Promise<string> => {
    const finding = workspace.auditFindings.find(a => a.id === findingId);
    if (!finding) throw new Error('Audit finding not found');

    const taskId = `task-from-audit-${Date.now()}`;
    const newTask: Task = {
      id: taskId,
      userId: currentUserId,
      projectId: finding.projectId,
      title: `Fix: ${finding.title}`,
      description: `Audit Finding [${finding.category} - Severity: ${finding.severity}]\n\nEvidence: ${finding.evidence}\n\nRecommended Fix: ${finding.recommendedFix}`,
      category: finding.category,
      relatedUrl: finding.affectedUrl,
      status: 'To Do',
      priority: finding.severity === 'Critical' ? 'Critical' : finding.severity === 'High' ? 'High' : 'Medium',
      assignee: finding.responsiblePerson || '',
      checklist: [
        { id: `c-${Date.now()}-1`, text: 'Investigate root cause', completed: false, required: true },
        { id: `c-${Date.now()}-2`, text: 'Implement recommended code fix', completed: false, required: true },
        { id: `c-${Date.now()}-3`, text: 'Verify fix on staging & Rich Results test', completed: false, required: true },
      ],
      createdAt: new Date().toISOString(),
    };

    await saveTask(newTask);
    await saveAuditFinding({ ...finding, status: 'In Progress', convertedTaskId: taskId });
    return taskId;
  };

  // Pages Inventory
  const savePageItem = async (pageData: Partial<PageItem> & { id?: string }) => {
    const id = pageData.id || `page-${Date.now()}`;
    const page: PageItem = {
      id,
      userId: currentUserId,
      projectId: pageData.projectId || workspace.activeProjectId,
      url: pageData.url || '',
      pageType: pageData.pageType || 'Product',
      httpStatus: Number(pageData.httpStatus) || 200,
      indexability: pageData.indexability || 'Indexable',
      canonicalUrl: pageData.canonicalUrl,
      primaryKeyword: pageData.primaryKeyword,
      topicCluster: pageData.topicCluster,
      titleTag: pageData.titleTag,
      metaDescription: pageData.metaDescription,
      lastCrawled: pageData.lastCrawled || new Date().toISOString().slice(0, 10),
      inlinksCount: Number(pageData.inlinksCount) || 0,
      outlinksCount: Number(pageData.outlinksCount) || 0,
      notes: pageData.notes,
    };

    updateAndPersist(prev => {
      const exists = prev.pages.some(p => p.id === id);
      const pages = exists ? prev.pages.map(p => (p.id === id ? page : p)) : [page, ...prev.pages];
      return { ...prev, pages };
    });

    await persistEntityToFirestore(currentUserId, page.projectId, 'pages', id, page);
  };

  const deletePageItem = async (id: string) => {
    const item = workspace.pages.find(p => p.id === id);
    if (!item) return;
    updateAndPersist(prev => ({ ...prev, pages: prev.pages.filter(p => p.id !== id) }));
    await deleteEntityFromFirestore(currentUserId, item.projectId, 'pages', id);
  };

  const importPages = async (newPages: Partial<PageItem>[]): Promise<number> => {
    let count = 0;
    for (const item of newPages) {
      if (item.url) {
        await savePageItem(item);
        count++;
      }
    }
    return count;
  };

  // Research Notes
  const saveResearchNote = async (noteData: Partial<ResearchNote> & { id?: string }) => {
    const id = noteData.id || `res-${Date.now()}`;
    const now = new Date().toISOString();
    const note: ResearchNote = {
      id,
      userId: currentUserId,
      projectId: noteData.projectId || workspace.activeProjectId,
      title: noteData.title || 'Untitled Note',
      researchType: noteData.researchType || 'General Note',
      summary: noteData.summary || '',
      detailedNotes: noteData.detailedNotes || '',
      sourceUrls: noteData.sourceUrls || '',
      relatedKeywords: noteData.relatedKeywords || '',
      relatedUrls: noteData.relatedUrls || '',
      decision: noteData.decision,
      tags: noteData.tags || '',
      createdAt: noteData.createdAt || now,
    };

    updateAndPersist(prev => {
      const exists = prev.researchNotes.some(r => r.id === id);
      const researchNotes = exists ? prev.researchNotes.map(r => (r.id === id ? note : r)) : [note, ...prev.researchNotes];
      return { ...prev, researchNotes };
    });

    await persistEntityToFirestore(currentUserId, note.projectId, 'research', id, note);
  };

  const deleteResearchNote = async (id: string) => {
    const item = workspace.researchNotes.find(r => r.id === id);
    if (!item) return;
    updateAndPersist(prev => ({ ...prev, researchNotes: prev.researchNotes.filter(r => r.id !== id) }));
    await deleteEntityFromFirestore(currentUserId, item.projectId, 'research', id);
  };

  // Opportunities
  const saveOpportunity = async (oppData: Partial<Opportunity> & { id?: string }) => {
    const id = oppData.id || `opp-${Date.now()}`;
    const now = new Date().toISOString();
    const opp: Opportunity = {
      id,
      userId: currentUserId,
      projectId: oppData.projectId || workspace.activeProjectId,
      title: oppData.title || 'Untitled Opportunity',
      source: oppData.source || 'Manual observation',
      relatedUrl: oppData.relatedUrl,
      relatedKeyword: oppData.relatedKeyword,
      potentialImpact: oppData.potentialImpact || 'Medium',
      confidence: oppData.confidence || 'Medium',
      effort: oppData.effort || 'Medium',
      businessValue: oppData.businessValue || '',
      priority: oppData.priority || 'P2 - High',
      status: oppData.status || 'Inbox',
      rationale: oppData.rationale || '',
      linkedTaskId: oppData.linkedTaskId,
      createdAt: oppData.createdAt || now,
    };

    updateAndPersist(prev => {
      const exists = prev.opportunities.some(o => o.id === id);
      const opportunities = exists ? prev.opportunities.map(o => (o.id === id ? opp : o)) : [opp, ...prev.opportunities];
      return { ...prev, opportunities };
    });

    await persistEntityToFirestore(currentUserId, opp.projectId, 'opportunities', id, opp);
  };

  const deleteOpportunity = async (id: string) => {
    const item = workspace.opportunities.find(o => o.id === id);
    if (!item) return;
    updateAndPersist(prev => ({ ...prev, opportunities: prev.opportunities.filter(o => o.id !== id) }));
    await deleteEntityFromFirestore(currentUserId, item.projectId, 'opportunities', id);
  };

  const convertOpportunityToTask = async (oppId: string): Promise<string> => {
    const opp = workspace.opportunities.find(o => o.id === oppId);
    if (!opp) throw new Error('Opportunity not found');

    const taskId = `task-from-opp-${Date.now()}`;
    const newTask: Task = {
      id: taskId,
      userId: currentUserId,
      projectId: opp.projectId,
      title: `Execute Opportunity: ${opp.title}`,
      description: `SEO Opportunity [Priority: ${opp.priority} - Expected Value: ${opp.businessValue}]\n\nRationale: ${opp.rationale}`,
      category: 'Growth Opportunity',
      relatedUrl: opp.relatedUrl,
      relatedKeyword: opp.relatedKeyword,
      status: 'To Do',
      priority: opp.priority.startsWith('P1') ? 'Critical' : opp.priority.startsWith('P2') ? 'High' : 'Medium',
      checklist: [
        { id: `c-${Date.now()}-1`, text: 'Validate strategy and competitor gap', completed: false, required: true },
        { id: `c-${Date.now()}-2`, text: 'Execute implementation plan', completed: false, required: true },
        { id: `c-${Date.now()}-3`, text: 'Track ranking & conversion uplift over 30 days', completed: false, required: true },
      ],
      createdAt: new Date().toISOString(),
    };

    await saveTask(newTask);
    await saveOpportunity({ ...opp, status: 'Planned', linkedTaskId: taskId });
    return taskId;
  };

  // Internal Links
  const saveInternalLink = async (linkData: Partial<InternalLink> & { id?: string }) => {
    const id = linkData.id || `link-${Date.now()}`;
    const link: InternalLink = {
      id,
      userId: currentUserId,
      projectId: linkData.projectId || workspace.activeProjectId,
      sourceUrl: linkData.sourceUrl || '',
      destinationUrl: linkData.destinationUrl || '',
      anchorText: linkData.anchorText || '',
      linkType: linkData.linkType || 'Contextual In-Content',
      status: linkData.status || 'Proposed',
      topicCluster: linkData.topicCluster,
      reason: linkData.reason || '',
      implementationDate: linkData.implementationDate,
    };

    updateAndPersist(prev => {
      const exists = prev.internalLinks.some(l => l.id === id);
      const internalLinks = exists ? prev.internalLinks.map(l => (l.id === id ? link : l)) : [link, ...prev.internalLinks];
      return { ...prev, internalLinks };
    });

    await persistEntityToFirestore(currentUserId, link.projectId, 'internalLinks', id, link);
  };

  const deleteInternalLink = async (id: string) => {
    const item = workspace.internalLinks.find(l => l.id === id);
    if (!item) return;
    updateAndPersist(prev => ({ ...prev, internalLinks: prev.internalLinks.filter(l => l.id !== id) }));
    await deleteEntityFromFirestore(currentUserId, item.projectId, 'internalLinks', id);
  };

  // Experiments
  const saveExperiment = async (expData: Partial<Experiment> & { id?: string }) => {
    const id = expData.id || `exp-${Date.now()}`;
    const now = new Date().toISOString();
    const exp: Experiment = {
      id,
      userId: currentUserId,
      projectId: expData.projectId || workspace.activeProjectId,
      title: expData.title || 'SEO Experiment',
      relatedUrl: expData.relatedUrl || '',
      category: expData.category || 'Title & Meta',
      description: expData.description || '',
      hypothesis: expData.hypothesis || '',
      previousValue: expData.previousValue || '',
      newValue: expData.newValue || '',
      implementationDate: expData.implementationDate || now.slice(0, 10),
      baselinePeriod: expData.baselinePeriod || '30 days prior',
      evaluationPeriod: expData.evaluationPeriod || '30 days post',
      outcome: expData.outcome || 'Testing',
      metricsSummary: expData.metricsSummary || '',
      confidence: expData.confidence || 'Medium',
      createdAt: expData.createdAt || now,
    };

    updateAndPersist(prev => {
      const exists = prev.experiments.some(e => e.id === id);
      const experiments = exists ? prev.experiments.map(e => (e.id === id ? exp : e)) : [exp, ...prev.experiments];
      return { ...prev, experiments };
    });

    await persistEntityToFirestore(currentUserId, exp.projectId, 'experiments', id, exp);
  };

  const deleteExperiment = async (id: string) => {
    const item = workspace.experiments.find(e => e.id === id);
    if (!item) return;
    updateAndPersist(prev => ({ ...prev, experiments: prev.experiments.filter(e => e.id !== id) }));
    await deleteEntityFromFirestore(currentUserId, item.projectId, 'experiments', id);
  };

  // Competitors
  const saveCompetitor = async (compData: Partial<Competitor> & { id?: string }) => {
    const id = compData.id || `comp-${Date.now()}`;
    const comp: Competitor = {
      id,
      userId: currentUserId,
      projectId: compData.projectId || workspace.activeProjectId,
      domain: compData.domain || '',
      competitorType: compData.competitorType || 'Direct SERP Competitor',
      market: compData.market || '',
      topRankingUrls: compData.topRankingUrls || '',
      contentGaps: compData.contentGaps || '',
      serpObservations: compData.serpObservations || '',
      notes: compData.notes || '',
      createdAt: compData.createdAt || new Date().toISOString(),
    };

    updateAndPersist(prev => {
      const exists = prev.competitors.some(c => c.id === id);
      const competitors = exists ? prev.competitors.map(c => (c.id === id ? comp : c)) : [comp, ...prev.competitors];
      return { ...prev, competitors };
    });

    await persistEntityToFirestore(currentUserId, comp.projectId, 'competitors', id, comp);
  };

  const deleteCompetitor = async (id: string) => {
    const item = workspace.competitors.find(c => c.id === id);
    if (!item) return;
    updateAndPersist(prev => ({ ...prev, competitors: prev.competitors.filter(c => c.id !== id) }));
    await deleteEntityFromFirestore(currentUserId, item.projectId, 'competitors', id);
  };

  const saveTopicNodes = async (nodes: TopicNode[]) => {
    updateAndPersist(prev => ({ ...prev, topicNodes: nodes }));
  };

  /* =========================================================
   * WEBSITE EXPERIENCE WORKSPACE MUTATORS
   * ========================================================= */

  const saveChangeRequest = async (reqData: Partial<ChangeRequest> & { id?: string }) => {
    const id = reqData.id || `cr-${Date.now()}`;
    const now = new Date().toISOString();
    const existing = workspace.changeRequests.find(r => r.id === id);

    const history = existing ? [...existing.history] : [];
    if (!existing) {
      history.push({
        timestamp: new Date().toLocaleString(),
        user: user?.displayName || 'User',
        action: 'Created change request',
      });
    } else if (reqData.status && reqData.status !== existing.status) {
      history.push({
        timestamp: new Date().toLocaleString(),
        user: user?.displayName || 'User',
        action: `Changed status to ${reqData.status}`,
      });
    }

    const req: ChangeRequest = {
      id,
      userId: currentUserId,
      projectId: reqData.projectId || workspace.activeProjectId,
      title: reqData.title || 'Untitled Request',
      description: reqData.description || '',
      desiredOutcome: reqData.desiredOutcome || '',
      requestType: reqData.requestType || 'UI/UX improvement',
      priority: reqData.priority || 'Medium',
      status: reqData.status || 'Idea',
      affectedPageUrl: reqData.affectedPageUrl || '',
      pageSectionOrComponent: reqData.pageSectionOrComponent || '',
      deviceScope: reqData.deviceScope || 'all',
      assignee: reqData.assignee,
      reviewer: reqData.reviewer,
      createdDate: reqData.createdDate || now.slice(0, 10),
      updatedDate: now.slice(0, 10),
      targetDate: reqData.targetDate || '',
      deploymentDate: reqData.deploymentDate,
      verifiedDate: reqData.verifiedDate,
      expectedImpact: reqData.expectedImpact || '',
      acceptanceCriteria: reqData.acceptanceCriteria || '',
      relatedTaskId: reqData.relatedTaskId,
      relatedAuditId: reqData.relatedAuditId,
      relatedContentId: reqData.relatedContentId,
      relatedKeyword: reqData.relatedKeyword,
      currentAssetUrl: reqData.currentAssetUrl,
      proposedAssetUrl: reqData.proposedAssetUrl,
      history,
    };

    updateAndPersist(prev => {
      const exists = prev.changeRequests.some(r => r.id === id);
      const changeRequests = exists ? prev.changeRequests.map(r => (r.id === id ? req : r)) : [req, ...prev.changeRequests];
      return { ...prev, changeRequests };
    });

    await persistEntityToFirestore(currentUserId, req.projectId, 'changeRequests', id, req);
  };

  const deleteChangeRequest = async (id: string) => {
    const item = workspace.changeRequests.find(r => r.id === id);
    if (!item) return;
    updateAndPersist(prev => ({ ...prev, changeRequests: prev.changeRequests.filter(r => r.id !== id) }));
    await deleteEntityFromFirestore(currentUserId, item.projectId, 'changeRequests', id);
  };

  const updateChangeRequestStatus = async (id: string, status: ChangeRequestStatus, note?: string) => {
    const req = workspace.changeRequests.find(r => r.id === id);
    if (!req) return;
    const now = new Date().toISOString();
    const historyItem = {
      timestamp: new Date().toLocaleString(),
      user: user?.displayName || 'User',
      action: `Moved status from ${req.status} to ${status}`,
      note,
    };

    const updates: Partial<ChangeRequest> = {
      status,
      history: [...req.history, historyItem],
      updatedDate: now.slice(0, 10),
    };

    if (status === 'Live' && !req.deploymentDate) {
      updates.deploymentDate = now.slice(0, 10);
    }
    if (status === 'Verified' && !req.verifiedDate) {
      updates.verifiedDate = now.slice(0, 10);
    }

    await saveChangeRequest({ ...req, ...updates });
  };

  const saveVisualAsset = async (assetData: Partial<VisualAsset> & { id?: string }) => {
    const id = assetData.id || `asset-${Date.now()}`;
    const now = new Date().toISOString();
    const existing = workspace.visualAssets.find(a => a.id === id);

    const version = assetData.version || existing?.version || 1;
    const versions = existing?.versions || [
      {
        version: 1,
        url: assetData.desktopUrl || '',
        uploadedAt: now.slice(0, 10),
        uploadedBy: user?.displayName || 'User',
      },
    ];

    const asset: VisualAsset = {
      id,
      userId: currentUserId,
      projectId: assetData.projectId || workspace.activeProjectId,
      name: assetData.name || 'Untitled Asset',
      description: assetData.description || '',
      category: assetData.category || 'Homepage banners',
      associatedRequestId: assetData.associatedRequestId,
      targetPageOrComponent: assetData.targetPageOrComponent || '',
      status: assetData.status || 'Draft',
      requiredDimensions: assetData.requiredDimensions || '1920x640',
      fileFormat: assetData.fileFormat || 'WebP',
      fileSize: assetData.fileSize || '120 KB',
      desktopUrl: assetData.desktopUrl || '',
      tabletUrl: assetData.tabletUrl,
      mobileUrl: assetData.mobileUrl,
      originalUrl: assetData.originalUrl,
      altText: assetData.altText || '',
      version,
      versions,
      sourceReference: assetData.sourceReference,
      createdAt: assetData.createdAt || now,
    };

    updateAndPersist(prev => {
      const exists = prev.visualAssets.some(a => a.id === id);
      const visualAssets = exists ? prev.visualAssets.map(a => (a.id === id ? asset : a)) : [asset, ...prev.visualAssets];
      return { ...prev, visualAssets };
    });

    await persistEntityToFirestore(currentUserId, asset.projectId, 'visualAssets', id, asset);
  };

  const deleteVisualAsset = async (id: string) => {
    const item = workspace.visualAssets.find(a => a.id === id);
    if (!item) return;
    updateAndPersist(prev => ({ ...prev, visualAssets: prev.visualAssets.filter(a => a.id !== id) }));
    await deleteEntityFromFirestore(currentUserId, item.projectId, 'visualAssets', id);
  };

  const addVisualAssetVersion = async (
    assetId: string,
    url: string,
    notes?: string,
    extra?: { dimensions?: string; fileSize?: string; tabletUrl?: string; mobileUrl?: string }
  ) => {
    const asset = workspace.visualAssets.find(a => a.id === assetId);
    if (!asset) return;
    const newVersionNum = asset.version + 1;
    const newVersionItem = {
      version: newVersionNum,
      url,
      tabletUrl: extra?.tabletUrl || asset.tabletUrl,
      mobileUrl: extra?.mobileUrl || asset.mobileUrl,
      dimensions: extra?.dimensions,
      fileSize: extra?.fileSize,
      uploadedAt: new Date().toISOString().slice(0, 10),
      uploadedBy: user?.displayName || 'User',
      notes,
    };

    await saveVisualAsset({
      ...asset,
      version: newVersionNum,
      desktopUrl: url,
      tabletUrl: extra?.tabletUrl || asset.tabletUrl,
      mobileUrl: extra?.mobileUrl || asset.mobileUrl,
      requiredDimensions: extra?.dimensions || asset.requiredDimensions,
      fileSize: extra?.fileSize || asset.fileSize,
      versions: [...asset.versions, newVersionItem],
    });

    addWebExpActivity({
      type: 'asset_upload',
      title: `Added version ${newVersionNum} to ${asset.name}`,
      description: notes || `Updated visual asset resolution/variants`,
      relatedId: asset.id,
      user: user?.displayName || 'User',
    });
  };

  const saveWebsitePage = async (pageData: Partial<WebsitePage> & { id?: string }) => {
    const id = pageData.id || `wpage-${Date.now()}`;
    const page: WebsitePage = {
      id,
      userId: currentUserId,
      projectId: pageData.projectId || workspace.activeProjectId,
      pageName: pageData.pageName || 'New Page',
      url: pageData.url || '',
      pageType: pageData.pageType || 'landing page',
      purpose: pageData.purpose || '',
      screenshotUrl: pageData.screenshotUrl,
      lastReviewedDate: pageData.lastReviewedDate || new Date().toISOString().slice(0, 10),
      status: pageData.status || 'Active',
      relatedSeoPageId: pageData.relatedSeoPageId,
    };

    updateAndPersist(prev => {
      const exists = prev.websitePages.some(p => p.id === id);
      const websitePages = exists ? prev.websitePages.map(p => (p.id === id ? page : p)) : [page, ...prev.websitePages];
      return { ...prev, websitePages };
    });

    await persistEntityToFirestore(currentUserId, page.projectId, 'websitePages', id, page);
  };

  const deleteWebsitePage = async (id: string) => {
    const item = workspace.websitePages.find(p => p.id === id);
    if (!item) return;
    updateAndPersist(prev => ({ ...prev, websitePages: prev.websitePages.filter(p => p.id !== id) }));
    await deleteEntityFromFirestore(currentUserId, item.projectId, 'websitePages', id);
  };

  const saveWebsiteComponent = async (compData: Partial<WebsiteComponent> & { id?: string }) => {
    const id = compData.id || `comp-${Date.now()}`;
    const comp: WebsiteComponent = {
      id,
      userId: currentUserId,
      projectId: compData.projectId || workspace.activeProjectId,
      name: compData.name || 'Component',
      componentType: compData.componentType || 'UI Block',
      description: compData.description || '',
      pages: compData.pages || [],
      screenshotUrl: compData.screenshotUrl,
      designRuleIds: compData.designRuleIds || [],
      implementationStatus: compData.implementationStatus || 'In Development',
    };

    updateAndPersist(prev => {
      const exists = prev.websiteComponents.some(c => c.id === id);
      const websiteComponents = exists ? prev.websiteComponents.map(c => (c.id === id ? comp : c)) : [comp, ...prev.websiteComponents];
      return { ...prev, websiteComponents };
    });

    await persistEntityToFirestore(currentUserId, comp.projectId, 'websiteComponents', id, comp);
  };

  const deleteWebsiteComponent = async (id: string) => {
    const item = workspace.websiteComponents.find(c => c.id === id);
    if (!item) return;
    updateAndPersist(prev => ({ ...prev, websiteComponents: prev.websiteComponents.filter(c => c.id !== id) }));
    await deleteEntityFromFirestore(currentUserId, item.projectId, 'websiteComponents', id);
  };

  const saveDesignRule = async (ruleData: Partial<DesignSystemRule> & { id?: string }) => {
    const id = ruleData.id || `ds-${Date.now()}`;
    const rule: DesignSystemRule = {
      id,
      userId: currentUserId,
      projectId: ruleData.projectId || workspace.activeProjectId,
      category: ruleData.category || 'Brand Colors & Tokens',
      name: ruleData.name || 'New Design Rule',
      description: ruleData.description || '',
      specification: ruleData.specification || '',
      tokenKey: ruleData.tokenKey,
      version: ruleData.version || '1.0',
      status: ruleData.status || 'Active',
      updatedAt: new Date().toISOString().slice(0, 10),
    };

    updateAndPersist(prev => {
      const exists = prev.designRules.some(r => r.id === id);
      const designRules = exists ? prev.designRules.map(r => (r.id === id ? rule : r)) : [rule, ...prev.designRules];
      return { ...prev, designRules };
    });

    await persistEntityToFirestore(currentUserId, rule.projectId, 'designRules', id, rule);
  };

  const deleteDesignRule = async (id: string) => {
    const item = workspace.designRules.find(r => r.id === id);
    if (!item) return;
    updateAndPersist(prev => ({ ...prev, designRules: prev.designRules.filter(r => r.id !== id) }));
    await deleteEntityFromFirestore(currentUserId, item.projectId, 'designRules', id);
  };

  const saveQARecord = async (qaData: Partial<QARecord> & { id?: string }) => {
    const id = qaData.id || `qa-${Date.now()}`;
    const qa: QARecord = {
      id,
      userId: currentUserId,
      projectId: qaData.projectId || workspace.activeProjectId,
      changeRequestId: qaData.changeRequestId || '',
      environment: qaData.environment || 'staging',
      testedUrl: qaData.testedUrl || '',
      device: qaData.device || 'Desktop & Mobile',
      browser: qaData.browser || 'Chrome & Safari',
      severity: qaData.severity || 'High',
      status: qaData.status || (qaData.result === 'Pass' ? 'Passed' : 'Open'),
      result: qaData.result || 'Pass',
      checklist: qaData.checklist || [],
      reportedIssues: qaData.reportedIssues || '',
      evidenceUrl: qaData.evidenceUrl,
      tester: qaData.tester || user?.displayName || 'QA Specialist',
      testDate: qaData.testDate || new Date().toISOString().slice(0, 10),
      retestResult: qaData.retestResult,
      deploymentTimestamp: qaData.deploymentTimestamp,
      verificationTimestamp: qaData.verificationTimestamp,
      followUpTaskId: qaData.followUpTaskId,
    };

    updateAndPersist(prev => {
      const exists = prev.qaRecords.some(q => q.id === id);
      const qaRecords = exists ? prev.qaRecords.map(q => (q.id === id ? qa : q)) : [qa, ...prev.qaRecords];
      return { ...prev, qaRecords };
    });

    await persistEntityToFirestore(currentUserId, qa.projectId, 'qaRecords', id, qa);
  };

  const deleteQARecord = async (id: string) => {
    const item = workspace.qaRecords.find(q => q.id === id);
    if (!item) return;
    updateAndPersist(prev => ({ ...prev, qaRecords: prev.qaRecords.filter(q => q.id !== id) }));
    await deleteEntityFromFirestore(currentUserId, item.projectId, 'qaRecords', id);
  };

  const createFollowUpTaskFromQA = async (qaId: string): Promise<string> => {
    const qa = workspace.qaRecords.find(q => q.id === qaId);
    if (!qa) throw new Error('QA Record not found');

    const taskId = `task-qa-fail-${Date.now()}`;
    const newTask: Task = {
      id: taskId,
      userId: currentUserId,
      projectId: qa.projectId,
      title: `QA Fix: Issues on ${qa.testedUrl}`,
      description: `QA Test Result: [${qa.result}] on ${qa.environment}\n\nReported Issues:\n${qa.reportedIssues}\n\nDevice: ${qa.device} - Browser: ${qa.browser}`,
      category: 'QA Bug Fix',
      relatedUrl: qa.testedUrl,
      status: 'To Do',
      priority: 'High',
      assignee: qa.tester,
      checklist: [
        { id: `qc-${Date.now()}-1`, text: 'Reproduce reported bug', completed: false, required: true },
        { id: `qc-${Date.now()}-2`, text: 'Fix visual or layout regression', completed: false, required: true },
        { id: `qc-${Date.now()}-3`, text: 'Re-run QA Checklist and verify', completed: false, required: true },
      ],
      createdAt: new Date().toISOString(),
    };

    await saveTask(newTask);
    await saveQARecord({ ...qa, followUpTaskId: taskId });
    return taskId;
  };

  const saveRelease = async (relData: Partial<ReleaseRecord> & { id?: string }) => {
    const id = relData.id || `rel-${Date.now()}`;
    const rel: ReleaseRecord = {
      id,
      userId: currentUserId,
      projectId: relData.projectId || workspace.activeProjectId,
      releaseVersion: relData.releaseVersion || 'v1.0.0',
      title: relData.title || 'New Release',
      scheduledDate: relData.scheduledDate || '',
      deploymentDate: relData.deploymentDate,
      verificationDate: relData.verificationDate,
      status: relData.status || 'Planned',
      changeRequestIds: relData.changeRequestIds || [],
      notes: relData.notes || '',
    };

    updateAndPersist(prev => {
      const exists = prev.releases.some(r => r.id === id);
      const releases = exists ? prev.releases.map(r => (r.id === id ? rel : r)) : [rel, ...prev.releases];
      return { ...prev, releases };
    });

    await persistEntityToFirestore(currentUserId, rel.projectId, 'releases', id, rel);
  };

  const deleteRelease = async (id: string) => {
    const item = workspace.releases.find(r => r.id === id);
    if (!item) return;
    updateAndPersist(prev => ({ ...prev, releases: prev.releases.filter(r => r.id !== id) }));
    await deleteEntityFromFirestore(currentUserId, item.projectId, 'releases', id);
  };

  const saveImprovementIdea = async (ideaData: Partial<WebsiteImprovementIdea> & { id?: string }) => {
    const id = ideaData.id || `idea-${Date.now()}`;
    const idea: WebsiteImprovementIdea = {
      id,
      userId: currentUserId,
      projectId: ideaData.projectId || workspace.activeProjectId,
      title: ideaData.title || 'Untitled Idea',
      description: ideaData.description || '',
      category: ideaData.category || 'General UX',
      priority: ideaData.priority || 'Medium',
      impact: ideaData.impact || 'Medium',
      effort: ideaData.effort || 'Medium',
      relatedPageUrl: ideaData.relatedPageUrl,
      relatedComponent: ideaData.relatedComponent,
      relatedOpportunityId: ideaData.relatedOpportunityId,
      status: ideaData.status || 'Idea',
      createdAt: ideaData.createdAt || new Date().toISOString().split('T')[0],
      convertedRequestId: ideaData.convertedRequestId,
    };

    updateAndPersist(prev => {
      const exists = prev.improvementIdeas.some(i => i.id === id);
      const improvementIdeas = exists
        ? prev.improvementIdeas.map(i => (i.id === id ? idea : i))
        : [idea, ...prev.improvementIdeas];
      return { ...prev, improvementIdeas };
    });

    await persistEntityToFirestore(currentUserId, idea.projectId, 'improvementIdeas', id, idea);
  };

  const deleteImprovementIdea = async (id: string) => {
    const item = workspace.improvementIdeas.find(i => i.id === id);
    if (!item) return;
    updateAndPersist(prev => ({
      ...prev,
      improvementIdeas: prev.improvementIdeas.filter(i => i.id !== id),
    }));
    await deleteEntityFromFirestore(currentUserId, item.projectId, 'improvementIdeas', id);
  };

  const convertIdeaToChangeRequest = async (ideaId: string): Promise<string> => {
    const idea = workspace.improvementIdeas.find(i => i.id === ideaId);
    if (!idea) throw new Error('Idea not found');

    const newCrId = `cr-${Date.now()}`;
    const newRequest: Partial<ChangeRequest> = {
      id: newCrId,
      projectId: idea.projectId,
      title: idea.title,
      description: idea.description,
      desiredOutcome: `Implement ${idea.title} to improve UX and conversion metrics.`,
      requestType: 'UI/UX improvement',
      priority: idea.priority,
      status: 'Brief Ready',
      affectedPageUrl: idea.relatedPageUrl || '',
      pageSectionOrComponent: idea.relatedComponent || 'Key Page Section',
      deviceScope: 'all',
      assignee: user?.displayName || 'Sara Mohammadi',
      reviewer: 'Product Lead',
      createdDate: new Date().toISOString().split('T')[0],
      updatedDate: new Date().toISOString().split('T')[0],
      relatedOpportunityIds: idea.relatedOpportunityId ? [idea.relatedOpportunityId] : [],
      creativeBrief: {
        objective: idea.title,
        problemStatement: idea.description,
        desiredOutcome: `Improve conversion and user satisfaction metrics.`,
        proposedDirection: `Address identified opportunity on ${idea.relatedPageUrl || 'target page'}.`,
        acceptanceCriteria: 'Clean responsive rendering, WCAG AA contrast compliance, fast LCP.',
      },
      history: [
        {
          timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
          user: user?.displayName || 'Product Team',
          action: `Converted from Backlog Idea: "${idea.title}"`,
        },
      ],
    };

    await saveChangeRequest(newRequest);
    await saveImprovementIdea({
      ...idea,
      status: 'Converted',
      convertedRequestId: newCrId,
    });

    addWebExpActivity({
      type: 'idea_created',
      title: `Backlog idea converted: ${idea.title}`,
      description: `Created Change Request ${newCrId} with initial Creative Brief.`,
      relatedId: newCrId,
      user: user?.displayName || 'Product Team',
    });

    return newCrId;
  };

  const addWebExpActivity = (activity: Omit<WebExperienceActivityItem, 'id' | 'timestamp'>) => {
    const newAct: WebExperienceActivityItem = {
      id: `act-${Date.now()}`,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      ...activity,
    };
    updateAndPersist(prev => ({
      ...prev,
      webActivities: [newAct, ...(prev.webActivities || []).slice(0, 49)],
    }));
  };

  const resetToDemoData = async () => {
    const fresh = getDefaultWorkspaceState(currentUserId);
    setWorkspace(fresh);
    saveLocalState(currentUserId, fresh);
  };

  const openQuickCreate = (type?: 'task' | 'keyword' | 'brief' | 'audit' | 'opportunity' | 'note' | 'change-request' | 'asset') => {
    setQuickCreateType(type || 'task');
    setIsQuickCreateOpen(true);
  };

  const closeQuickCreate = () => setIsQuickCreateOpen(false);
  const openGlobalSearch = () => setIsGlobalSearchOpen(true);
  const closeGlobalSearch = () => setIsGlobalSearchOpen(false);

  const openDriveExport = (data: { title: string; content: string; mimeType: string }) => {
    setDriveExportData(data);
    setIsDriveExportOpen(true);
  };

  const closeDriveExport = () => {
    setIsDriveExportOpen(false);
    setDriveExportData(null);
  };

  const openAuthModal = () => setIsAuthModalOpen(true);
  const closeAuthModal = () => setIsAuthModalOpen(false);

  // Global keyboard shortcut: Cmd+K / Ctrl+K opens global search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsGlobalSearchOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <WorkspaceContext.Provider
      value={{
        user,
        isLoadingAuth,
        driveAccessToken,
        loginWithGoogle,
        loginAsGuest,
        logout,
        language,
        setLanguage,
        isRtl,
        activeRoute,
        setActiveRoute,
        webExpSubTab,
        setWebExpSubTab,
        imageStudioTool,
        setImageStudioTool,
        projects: workspace.projects,
        activeProjectId: workspace.activeProjectId,
        activeProject,
        setActiveProjectId,
        saveProject,
        deleteProject,
        tasks: workspace.tasks,
        keywords: workspace.keywords,
        pages: workspace.pages,
        contentBriefs: workspace.contentBriefs,
        auditFindings: workspace.auditFindings,
        researchNotes: workspace.researchNotes,
        opportunities: workspace.opportunities,
        internalLinks: workspace.internalLinks,
        experiments: workspace.experiments,
        competitors: workspace.competitors,
        performance: workspace.performance,
        checklistTemplates: workspace.checklistTemplates,
        topicNodes: workspace.topicNodes,
        changeRequests: workspace.changeRequests,
        visualAssets: workspace.visualAssets,
        websitePages: workspace.websitePages,
        websiteComponents: workspace.websiteComponents,
        designRules: workspace.designRules,
        qaRecords: workspace.qaRecords,
        releases: workspace.releases,
        saveTask,
        deleteTask,
        toggleTaskChecklistItem,
        applyChecklistTemplateToTask,
        saveKeyword,
        deleteKeyword,
        importKeywords,
        saveContentBrief,
        deleteContentBrief,
        saveAuditFinding,
        deleteAuditFinding,
        convertAuditFindingToTask,
        savePageItem,
        deletePageItem,
        importPages,
        saveResearchNote,
        deleteResearchNote,
        saveOpportunity,
        deleteOpportunity,
        convertOpportunityToTask,
        saveInternalLink,
        deleteInternalLink,
        saveExperiment,
        deleteExperiment,
        saveCompetitor,
        deleteCompetitor,
        saveTopicNodes,
        saveChangeRequest,
        deleteChangeRequest,
        updateChangeRequestStatus,
        saveVisualAsset,
        deleteVisualAsset,
        addVisualAssetVersion,
        saveWebsitePage,
        deleteWebsitePage,
        saveWebsiteComponent,
        deleteWebsiteComponent,
        saveDesignRule,
        deleteDesignRule,
        saveQARecord,
        deleteQARecord,
        createFollowUpTaskFromQA,
        saveRelease,
        deleteRelease,
        improvementIdeas: workspace.improvementIdeas,
        webActivities: workspace.webActivities,
        saveImprovementIdea,
        deleteImprovementIdea,
        convertIdeaToChangeRequest,
        addWebExpActivity,
        isQuickCreateOpen,
        quickCreateType,
        openQuickCreate,
        closeQuickCreate,
        isGlobalSearchOpen,
        openGlobalSearch,
        closeGlobalSearch,
        isDriveExportOpen,
        driveExportData,
        openDriveExport,
        closeDriveExport,
        isAuthModalOpen,
        openAuthModal,
        closeAuthModal,
        resetToDemoData,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
};

export const useWorkspace = () => {
  const context = useContext(WorkspaceContext);
  if (!context) {
    throw new Error('useWorkspace must be used within a WorkspaceProvider');
  }
  return context;
};
