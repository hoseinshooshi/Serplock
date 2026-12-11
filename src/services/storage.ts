/**
 * Storage & Firestore Persistence Layer
 * Provides full CRUD operations for SEO Workspace and Website Experience Workspace
 */
import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  getDocs,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase.ts';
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
  WebsiteImprovementIdea,
  WebExperienceActivityItem,
} from '../types/seo.ts';
import {
  SEED_PROJECT,
  SEED_TASKS,
  SEED_KEYWORDS,
  SEED_PAGES,
  SEED_CONTENT_BRIEFS,
  SEED_AUDIT_FINDINGS,
  SEED_RESEARCH_NOTES,
  SEED_OPPORTUNITIES,
  SEED_INTERNAL_LINKS,
  SEED_EXPERIMENTS,
  SEED_COMPETITORS,
  SEED_PERFORMANCE_DATA,
  SEED_CHECKLIST_TEMPLATES,
  SEED_TOPIC_NODES,
  SEED_CHANGE_REQUESTS,
  SEED_VISUAL_ASSETS,
  SEED_WEBSITE_PAGES,
  SEED_WEBSITE_COMPONENTS,
  SEED_DESIGN_RULES,
  SEED_QA_RECORDS,
  SEED_RELEASES,
  SEED_IMPROVEMENT_IDEAS,
  SEED_WEB_ACTIVITIES,
} from '../data/seedData.ts';

export interface WorkspaceState {
  projects: Project[];
  activeProjectId: string;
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
  // Website Experience
  changeRequests: ChangeRequest[];
  visualAssets: VisualAsset[];
  websitePages: WebsitePage[];
  websiteComponents: WebsiteComponent[];
  designRules: DesignSystemRule[];
  qaRecords: QARecord[];
  releases: ReleaseRecord[];
  improvementIdeas: WebsiteImprovementIdea[];
  webActivities: WebExperienceActivityItem[];
}

const LOCAL_STORAGE_KEY = 'seo_workspace_local_data';

export function getDefaultWorkspaceState(userId: string = 'demo-user'): WorkspaceState {
  return {
    projects: [{ ...SEED_PROJECT, userId }],
    activeProjectId: SEED_PROJECT.id,
    tasks: SEED_TASKS.map(t => ({ ...t, userId })),
    keywords: SEED_KEYWORDS.map(k => ({ ...k, userId })),
    pages: SEED_PAGES.map(p => ({ ...p, userId })),
    contentBriefs: SEED_CONTENT_BRIEFS.map(b => ({ ...b, userId })),
    auditFindings: SEED_AUDIT_FINDINGS.map(a => ({ ...a, userId })),
    researchNotes: SEED_RESEARCH_NOTES.map(r => ({ ...r, userId })),
    opportunities: SEED_OPPORTUNITIES.map(o => ({ ...o, userId })),
    internalLinks: SEED_INTERNAL_LINKS.map(l => ({ ...l, userId })),
    experiments: SEED_EXPERIMENTS.map(e => ({ ...e, userId })),
    competitors: SEED_COMPETITORS.map(c => ({ ...c, userId })),
    performance: [...SEED_PERFORMANCE_DATA],
    checklistTemplates: SEED_CHECKLIST_TEMPLATES.map(t => ({ ...t, userId })),
    topicNodes: [...SEED_TOPIC_NODES],
    // Website Experience
    changeRequests: SEED_CHANGE_REQUESTS.map(cr => ({ ...cr, userId })),
    visualAssets: SEED_VISUAL_ASSETS.map(va => ({ ...va, userId })),
    websitePages: SEED_WEBSITE_PAGES.map(wp => ({ ...wp, userId })),
    websiteComponents: SEED_WEBSITE_COMPONENTS.map(wc => ({ ...wc, userId })),
    designRules: SEED_DESIGN_RULES.map(dr => ({ ...dr, userId })),
    qaRecords: SEED_QA_RECORDS.map(qa => ({ ...qa, userId })),
    releases: SEED_RELEASES.map(rel => ({ ...rel, userId })),
    improvementIdeas: SEED_IMPROVEMENT_IDEAS.map(idea => ({ ...idea, userId })),
    webActivities: [...SEED_WEB_ACTIVITIES],
  };
}

export function loadLocalState(userId: string): WorkspaceState {
  try {
    const raw = localStorage.getItem(`${LOCAL_STORAGE_KEY}_${userId}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      // Merge with defaults to ensure all arrays exist
      const fallback = getDefaultWorkspaceState(userId);
      return {
        ...fallback,
        ...parsed,
      };
    }
  } catch (err) {
    console.warn('Could not read local cache:', err);
  }
  return getDefaultWorkspaceState(userId);
}

export function saveLocalState(userId: string, state: WorkspaceState) {
  try {
    localStorage.setItem(`${LOCAL_STORAGE_KEY}_${userId}`, JSON.stringify(state));
  } catch (err) {
    console.warn('Could not write local cache:', err);
  }
}

/**
 * Loads full workspace data from Firestore for the given user,
 * falling back to local storage and initializing seed data if newly signed in.
 */
export async function loadUserDataFromFirestore(userId: string): Promise<WorkspaceState> {
  if (!userId) {
    return getDefaultWorkspaceState('demo-user');
  }

  const localState = loadLocalState(userId);

  try {
    // Check if user has projects in Firestore
    const projectsCol = collection(db, 'users', userId, 'projects');
    const projectSnap = await getDocs(projectsCol);

    if (projectSnap.empty) {
      // First time user in Firestore: seed their initial demo project in Firestore!
      console.log('Seeding initial data into Firestore for user:', userId);
      await seedUserFirestore(userId, localState);
      return localState;
    }

    // Projects exist, load projects
    const remoteProjects: Project[] = [];
    projectSnap.forEach(d => remoteProjects.push(d.data() as Project));

    const activeProjId = remoteProjects.length > 0 ? remoteProjects[0].id : localState.activeProjectId;

    // Load subcollections for the active project
    const fetchSubcollection = async (name: string) => {
      try {
        const snap = await getDocs(collection(db, 'users', userId, 'projects', activeProjId, name));
        return snap.docs.map(d => d.data());
      } catch (err) {
        console.warn(`Error loading subcollection ${name}:`, err);
        return [];
      }
    };

    const [
      remoteTasks,
      remoteKeywords,
      remotePages,
      remoteBriefs,
      remoteAudits,
      remoteResearch,
      remoteOpportunities,
      remoteInternalLinks,
      remoteExperiments,
      remoteCompetitors,
      remoteChangeRequests,
      remoteVisualAssets,
      remoteWebsitePages,
      remoteWebsiteComponents,
      remoteDesignRules,
      remoteQARecords,
      remoteReleases,
      remoteImprovementIdeas,
      remoteWebActivities,
    ] = await Promise.all([
      fetchSubcollection('tasks'),
      fetchSubcollection('keywords'),
      fetchSubcollection('pages'),
      fetchSubcollection('contents'),
      fetchSubcollection('audits'),
      fetchSubcollection('research'),
      fetchSubcollection('opportunities'),
      fetchSubcollection('internalLinks'),
      fetchSubcollection('experiments'),
      fetchSubcollection('competitors'),
      fetchSubcollection('changeRequests'),
      fetchSubcollection('visualAssets'),
      fetchSubcollection('websitePages'),
      fetchSubcollection('websiteComponents'),
      fetchSubcollection('designRules'),
      fetchSubcollection('qaRecords'),
      fetchSubcollection('releases'),
      fetchSubcollection('improvementIdeas'),
      fetchSubcollection('webActivities'),
    ]);

    const mergedState: WorkspaceState = {
      ...localState,
      projects: remoteProjects,
      activeProjectId: activeProjId,
      tasks: remoteTasks.length > 0 ? (remoteTasks as Task[]) : localState.tasks,
      keywords: remoteKeywords.length > 0 ? (remoteKeywords as Keyword[]) : localState.keywords,
      pages: remotePages.length > 0 ? (remotePages as PageItem[]) : localState.pages,
      contentBriefs: remoteBriefs.length > 0 ? (remoteBriefs as ContentBrief[]) : localState.contentBriefs,
      auditFindings: remoteAudits.length > 0 ? (remoteAudits as AuditFinding[]) : localState.auditFindings,
      researchNotes: remoteResearch.length > 0 ? (remoteResearch as ResearchNote[]) : localState.researchNotes,
      opportunities: remoteOpportunities.length > 0 ? (remoteOpportunities as Opportunity[]) : localState.opportunities,
      internalLinks: remoteInternalLinks.length > 0 ? (remoteInternalLinks as InternalLink[]) : localState.internalLinks,
      experiments: remoteExperiments.length > 0 ? (remoteExperiments as Experiment[]) : localState.experiments,
      competitors: remoteCompetitors.length > 0 ? (remoteCompetitors as Competitor[]) : localState.competitors,
      // Website Experience
      changeRequests: remoteChangeRequests.length > 0 ? (remoteChangeRequests as ChangeRequest[]) : localState.changeRequests,
      visualAssets: remoteVisualAssets.length > 0 ? (remoteVisualAssets as VisualAsset[]) : localState.visualAssets,
      websitePages: remoteWebsitePages.length > 0 ? (remoteWebsitePages as WebsitePage[]) : localState.websitePages,
      websiteComponents: remoteWebsiteComponents.length > 0 ? (remoteWebsiteComponents as WebsiteComponent[]) : localState.websiteComponents,
      designRules: remoteDesignRules.length > 0 ? (remoteDesignRules as DesignSystemRule[]) : localState.designRules,
      qaRecords: remoteQARecords.length > 0 ? (remoteQARecords as QARecord[]) : localState.qaRecords,
      releases: remoteReleases.length > 0 ? (remoteReleases as ReleaseRecord[]) : localState.releases,
      improvementIdeas: remoteImprovementIdeas.length > 0 ? (remoteImprovementIdeas as WebsiteImprovementIdea[]) : localState.improvementIdeas,
      webActivities: remoteWebActivities.length > 0 ? (remoteWebActivities as WebExperienceActivityItem[]) : localState.webActivities,
    };

    saveLocalState(userId, mergedState);
    return mergedState;
  } catch (error) {
    console.warn('Firestore load failed (offline or guest), using local storage:', error);
    return localState;
  }
}

/**
 * Seeds initial demo project to Firestore when user signs in for the first time
 */
async function seedUserFirestore(userId: string, state: WorkspaceState) {
  try {
    const proj = state.projects[0];
    if (!proj) return;

    // Save project document
    await setDoc(doc(db, 'users', userId, 'projects', proj.id), proj);

    // Save some key items
    for (const t of state.tasks.slice(0, 3)) {
      await setDoc(doc(db, 'users', userId, 'projects', proj.id, 'tasks', t.id), t);
    }
    for (const kw of state.keywords.slice(0, 3)) {
      await setDoc(doc(db, 'users', userId, 'projects', proj.id, 'keywords', kw.id), kw);
    }
    for (const cr of state.changeRequests.slice(0, 3)) {
      await setDoc(doc(db, 'users', userId, 'projects', proj.id, 'changeRequests', cr.id), cr);
    }
  } catch (err) {
    console.warn('Non-fatal: could not complete Firestore seed:', err);
  }
}

/**
 * Persists a single record to Firestore and updates local state
 */
export async function persistEntityToFirestore(
  userId: string,
  projectId: string,
  collectionName: string,
  entityId: string,
  data: object
) {
  if (!userId || userId === 'demo-user') return;
  try {
    const path = `users/${userId}/projects/${projectId}/${collectionName}`;
    const docRef = doc(db, path, entityId);
    await setDoc(docRef, data, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${userId}/projects/${projectId}/${collectionName}/${entityId}`);
  }
}

/**
 * Deletes a single record from Firestore
 */
export async function deleteEntityFromFirestore(
  userId: string,
  projectId: string,
  collectionName: string,
  entityId: string
) {
  if (!userId || userId === 'demo-user') return;
  try {
    const path = `users/${userId}/projects/${projectId}/${collectionName}`;
    const docRef = doc(db, path, entityId);
    await deleteDoc(docRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${userId}/projects/${projectId}/${collectionName}/${entityId}`);
  }
}
