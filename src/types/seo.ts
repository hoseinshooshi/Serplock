/**
 * SEO & Website Experience Workspace Type Definitions
 */

export type ProjectType = 'ecommerce' | 'content' | 'local' | 'saas' | 'corporate' | 'custom';
export type ProjectStatus = 'active' | 'paused' | 'archived';

export interface Project {
  id: string;
  userId: string;
  name: string;
  domain: string;
  description: string;
  projectType: ProjectType;
  primaryMarket: string;
  targetLanguage: string;
  goals: string;
  targetAudience: string;
  competitors: string;
  status: ProjectStatus;
  startDate: string;
  reviewDate: string;
  createdAt: string;
  updatedAt: string;
}

export type TaskStatus = 'Backlog' | 'To Do' | 'In Progress' | 'Blocked' | 'In Review' | 'Completed' | 'Archived';
export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Critical';

export interface ChecklistItem {
  id: string;
  text: string;
  completed: boolean;
  required?: boolean;
  notes?: string;
  completedAt?: string;
  completedBy?: string;
}

export interface Task {
  id: string;
  userId: string;
  projectId: string;
  title: string;
  description: string;
  category: string;
  relatedUrl?: string;
  relatedKeyword?: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignee?: string;
  startDate?: string;
  dueDate?: string;
  estimatedEffort?: string;
  actualEffort?: string;
  dependencies?: string;
  checklist: ChecklistItem[];
  createdAt: string;
  updatedAt?: string;
}

export type SearchIntent = 'Informational' | 'Commercial' | 'Transactional' | 'Navigational';
export type KeywordPriority = 'Low' | 'Medium' | 'High';
export type ResearchStatus = 'Identified' | 'Targeted' | 'Ranking' | 'Deprecated';

export interface Keyword {
  id: string;
  userId: string;
  projectId: string;
  keyword: string;
  searchIntent: SearchIntent;
  topicCluster: string;
  parentTopic?: string;
  role: 'Primary' | 'Secondary';
  searchVolume: number;
  keywordDifficulty: number;
  cpc: number;
  country: string;
  language: string;
  targetUrl?: string;
  currentRankingUrl?: string;
  priority: KeywordPriority;
  researchStatus: ResearchStatus;
  dataSource: string;
  dateCollected: string;
  notes?: string;
}

export type ContentStatus = 'Idea' | 'Research' | 'Brief Ready' | 'Writing' | 'Editing' | 'Approved' | 'Scheduled' | 'Published' | 'Needs Update';
export type ContentAction = 'Create' | 'Update' | 'Consolidate' | 'Redirect' | 'Review';

export interface ContentBrief {
  id: string;
  userId: string;
  projectId: string;
  title: string;
  contentType: string;
  primaryKeyword: string;
  secondaryKeywords: string;
  topicCluster: string;
  searchIntent: SearchIntent;
  targetUrl: string;
  existingUrl?: string;
  contentAction: ContentAction;
  writer?: string;
  reviewer?: string;
  status: ContentStatus;
  priority: 'Low' | 'Medium' | 'High';
  dueDate?: string;
  publicationDate?: string;
  lastReviewedDate?: string;
  outline: string;
  questionsToAnswer: string;
  keyEntities?: string;
  internalLinkSuggestions: string;
  editorialNotes: string;
  sources?: string;
  createdAt: string;
}

export type AuditSeverity = 'Critical' | 'High' | 'Medium' | 'Low' | 'Notice';
export type AuditStatus = 'Observed' | 'Suspected' | 'Recommended' | 'In Progress' | 'Implemented' | 'Verified';

export interface AuditFinding {
  id: string;
  userId: string;
  projectId: string;
  title: string;
  issueTitle?: string;
  category: string;
  severity: AuditSeverity;
  status: AuditStatus;
  affectedUrl: string;
  evidence: string;
  recommendedFix: string;
  effort: 'Low' | 'Medium' | 'High';
  confidence?: 'High' | 'Medium' | 'Low';
  responsiblePerson?: string;
  verificationStatus?: string;
  convertedTaskId?: string;
  createdAt: string;
}

export interface PageItem {
  id: string;
  userId: string;
  projectId: string;
  url: string;
  pageType: string;
  httpStatus: number;
  indexability: 'Indexable' | 'Noindex' | 'Blocked by robots' | 'Canonicalized' | 'Unknown';
  canonicalUrl?: string;
  primaryKeyword?: string;
  topicCluster?: string;
  titleTag?: string;
  metaDescription?: string;
  lastCrawled?: string;
  inlinksCount: number;
  outlinksCount: number;
  notes?: string;
}

export type ResearchType = 'Keyword Research' | 'SERP Analysis' | 'Competitor Analysis' | 'Technical Investigation' | 'Content Research' | 'Strategic Hypothesis' | 'General Note' | 'Meeting Note';

export interface ResearchNote {
  id: string;
  userId: string;
  projectId: string;
  title: string;
  researchType: ResearchType;
  summary: string;
  detailedNotes: string;
  sourceUrls: string;
  relatedKeywords: string;
  relatedUrls: string;
  decision?: string;
  tags: string;
  createdAt: string;
}

export type OpportunityStatus = 'Inbox' | 'Investigating' | 'Validated' | 'Planned' | 'In Progress' | 'Completed' | 'Rejected';

export interface Opportunity {
  id: string;
  userId: string;
  projectId: string;
  title: string;
  source: string;
  relatedUrl?: string;
  relatedKeyword?: string;
  potentialImpact: 'High' | 'Medium' | 'Low';
  estimatedImpact?: string;
  estimatedTrafficGain?: string;
  confidence: 'High' | 'Medium' | 'Low';
  effort: 'Low' | 'Medium' | 'High';
  businessValue: string;
  priority: 'P1 - Immediate' | 'P2 - High' | 'P3 - Medium' | 'P4 - Backlog';
  status: OpportunityStatus;
  rationale: string;
  linkedTaskId?: string;
  createdAt: string;
}

export interface InternalLink {
  id: string;
  userId: string;
  projectId: string;
  sourceUrl: string;
  destinationUrl: string;
  anchorText: string;
  linkType: 'Contextual In-Content' | 'Navigation / Menu' | 'Footer' | 'Related Posts' | 'Sidebar';
  status: 'Proposed' | 'Implemented' | 'Verified' | 'Removed';
  topicCluster?: string;
  reason: string;
  implementationDate?: string;
}

export interface Experiment {
  id: string;
  userId: string;
  projectId: string;
  title: string;
  name?: string;
  relatedUrl: string;
  category: string;
  description: string;
  hypothesis: string;
  previousValue: string;
  newValue: string;
  implementationDate: string;
  baselinePeriod: string;
  evaluationPeriod: string;
  outcome: 'Positive' | 'Neutral' | 'Negative' | 'Inconclusive' | 'Testing';
  metricsSummary: string;
  confidence: 'High' | 'Medium' | 'Low';
  createdAt: string;
}

export interface Competitor {
  id: string;
  userId: string;
  projectId: string;
  domain: string;
  competitorType: 'Direct SERP Competitor' | 'Industry Giant' | 'Niche Specialist' | 'Affiliate / Aggregator';
  market: string;
  topRankingUrls: string;
  contentGaps: string;
  serpObservations: string;
  notes: string;
  createdAt: string;
}

export interface PerformanceDay {
  date: string;
  clicks: number;
  impressions: number;
  ctr: number;
  avgPosition: number;
  organicSessions: number;
  conversions: number;
  annotation?: string;
}

export interface ChecklistTemplate {
  id: string;
  userId: string;
  name: string;
  category: string;
  description: string;
  items: { title: string; required?: boolean }[];
  isDefault?: boolean;
}

export interface TopicNode {
  id: string;
  title: string;
  type: 'pillar' | 'cluster' | 'article' | 'commercial';
  url?: string;
  keyword?: string;
  volume?: number;
  status?: string;
  parentId?: string;
}

/* =========================================================
 * WEBSITE EXPERIENCE WORKSPACE TYPES
 * ========================================================= */

export type ChangeRequestType = 
  | 'Banner or promotional graphic'
  | 'Product image or product gallery'
  | 'Product photography update'
  | 'Category thumbnail'
  | 'UI/UX improvement'
  | 'Page redesign'
  | 'Landing page redesign'
  | 'Reusable component update'
  | 'Navigation or interaction improvement'
  | 'Brand and design-system update'
  | 'Design-system compliance update'
  | 'Website bug or visual inconsistency'
  | 'Bug fix / visual glitch'
  | 'Other';

export type DeviceScope = 'all' | 'desktop' | 'tablet' | 'mobile';

export type ChangeRequestStatus = 
  | 'Idea'
  | 'Brief Ready'
  | 'Design in Progress'
  | 'Awaiting Review'
  | 'Approved'
  | 'Ready for Implementation'
  | 'Implementation in Progress'
  | 'QA'
  | 'Ready to Publish'
  | 'Live'
  | 'Verified'
  | 'Blocked'
  | 'Rejected'
  | 'Archived';

export interface RequestHistoryItem {
  timestamp: string;
  user: string;
  action: string;
  note?: string;
}

export interface CreativeBrief {
  objective?: string;
  problemStatement?: string;
  currentProblem?: string;
  desiredOutcome?: string;
  proposedDirection?: string;
  references?: string;
  visualReferences?: string;
  copyHeadlines?: string;
  copyBody?: string;
  copyText?: string;
  ctaText?: string;
  callToActionText?: string;
  requiredDimensions?: string;
  responsiveVariants?: string;
  responsiveRequirements?: string;
  visualConstraints?: string;
  deliverables?: string;
  acceptanceCriteria?: string;
}

export interface StageVisual {
  stage: 'current' | 'proposed' | 'implemented' | 'verified' | 'Current' | 'Proposed' | 'Implemented' | 'Verified';
  imageUrl: string;
  assetVersion?: number;
  version?: string;
  comment?: string;
  date?: string;
}

export interface ChangeRequest {
  id: string;
  userId: string;
  projectId: string;
  title: string;
  description: string;
  desiredOutcome: string;
  requestType: ChangeRequestType;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  status: ChangeRequestStatus;
  affectedPageUrl: string;
  pageSectionOrComponent: string;
  deviceScope: 'all' | 'desktop' | 'tablet' | 'mobile';
  assignee?: string;
  reviewer?: string;
  createdDate: string;
  updatedDate: string;
  targetDate: string;
  deploymentDate?: string;
  verifiedDate?: string;
  expectedImpact: string;
  acceptanceCriteria: string;

  // Creative Brief
  creativeBrief?: CreativeBrief;

  // Multi-relation system
  relatedTaskId?: string;
  relatedAuditId?: string;
  relatedOpportunityId?: string;
  relatedContentId?: string;
  relatedKeyword?: string;
  relatedTaskIds?: string[];
  relatedAssetIds?: string[];
  relatedPageIds?: string[];
  relatedComponentIds?: string[];
  relatedAuditIds?: string[];
  relatedOpportunityIds?: string[];
  relatedKeywordIds?: string[];
  relatedContentIds?: string[];
  relatedExperimentIds?: string[];
  relatedQARecordIds?: string[];
  relatedReleaseIds?: string[];

  // 4-Stage visual progression (Current -> Proposed -> Implemented -> Verified)
  currentAssetUrl?: string;
  proposedAssetUrl?: string;
  implementedAssetUrl?: string;
  verifiedAssetUrl?: string;
  stageVisuals?: StageVisual[];

  history: RequestHistoryItem[];
}

export type AssetCategory = 
  | 'Homepage banners'
  | 'Promotional campaign graphics'
  | 'Product images'
  | 'Product texture close-ups'
  | 'Category thumbnails'
  | 'Icons and illustrations'
  | 'Backgrounds and decorative graphics'
  | 'Other';

export type VisualAssetType =
  | 'Banner'
  | 'Product Image'
  | 'Product Texture'
  | 'Product Thumbnail'
  | 'Category Image'
  | 'Icon'
  | 'Illustration'
  | 'Screenshot'
  | 'Other';

export type VisualAssetStatus = 'Draft' | 'In Review' | 'Approved' | 'Ready to Publish' | 'Published' | 'Archived';
export type AssetStatus = VisualAssetStatus;

export interface AssetVersionItem {
  version: number;
  url: string;
  tabletUrl?: string;
  mobileUrl?: string;
  uploadedAt: string;
  uploadedBy: string;
  notes?: string;
  dimensions?: string;
  fileSize?: string;
}

export interface VisualAsset {
  id: string;
  userId: string;
  projectId: string;
  name: string;
  description: string;
  category: AssetCategory;
  assetType?: VisualAssetType;
  associatedRequestId?: string;
  targetPageOrComponent: string;
  status: VisualAssetStatus;
  requiredDimensions: string;
  fileFormat: string;
  fileSize: string;
  desktopUrl: string;
  tabletUrl?: string;
  mobileUrl?: string;
  originalUrl?: string;
  originalFileUrl?: string;
  usageLocation?: string;
  mimeType?: string;
  altText: string;
  version: number;
  versions: AssetVersionItem[];
  sourceReference?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface WebsitePage {
  id: string;
  userId: string;
  projectId: string;
  pageName: string;
  url: string;
  pageType: 'homepage' | 'category' | 'product' | 'landing page' | 'article' | 'other';
  purpose: string;
  screenshotUrl?: string;
  lastReviewedDate: string;
  lastChangedDate?: string;
  status: 'Active' | 'Under Redesign' | 'Staging' | 'Deprecated';
  componentIds?: string[];
  relatedChangeRequestIds?: string[];
  relatedAuditIds?: string[];
  relatedAssetIds?: string[];
  relatedSeoPageId?: string;
  notes?: string;
}

export interface WebsiteComponent {
  id: string;
  userId: string;
  projectId: string;
  name: string;
  componentType: string;
  description: string;
  pages: string[]; // URLs or page names
  screenshotUrl?: string;
  currentVersion?: string;
  proposedVersion?: string;
  designRuleIds: string[];
  relatedChangeRequestIds?: string[];
  qaHistoryIds?: string[];
  implementationStatus: 'Production' | 'In Development' | 'Needs QA' | 'Deprecated';
}

export interface DesignSystemRule {
  id: string;
  userId: string;
  projectId: string;
  category: 
    | 'Brand Colors & Tokens'
    | 'Typography & Hierarchy'
    | 'Spacing & Layout'
    | 'Buttons, Links & Forms'
    | 'Component Patterns'
    | 'Border Radii & Shadows'
    | 'Image Specs & Ratios'
    | 'Product Photography Style'
    | 'Banner Specs'
    | 'Responsive Breakpoints'
    | 'Accessibility & Contrast';
  name: string;
  description: string;
  specification: string;
  tokenKey?: string;
  version: string;
  status: 'Active' | 'Draft' | 'Deprecated';
  updatedAt: string;
}

export interface QACheckItem {
  id: string;
  title: string;
  category: string;
  passed: boolean;
  notes?: string;
}

export interface QARecord {
  id: string;
  userId: string;
  projectId: string;
  changeRequestId: string;
  pageId?: string;
  componentId?: string;
  environment: 'local' | 'staging' | 'production';
  testedUrl: string;
  device: string;
  browser: string;
  viewport?: string;
  expectedResult?: string;
  actualResult?: string;
  severity: 'Critical' | 'High' | 'Medium' | 'Low';
  status?: 'Open' | 'In Progress' | 'Passed' | 'Failed' | 'Verified';
  result: 'Pass' | 'Fail' | 'Blocked' | 'Not Tested';
  checklist: QACheckItem[];
  reportedIssues: string;
  evidenceUrl?: string;
  tester: string;
  testDate: string;
  retestResult?: string;
  deploymentTimestamp?: string;
  verificationTimestamp?: string;
  followUpTaskId?: string;
}

export interface ReleaseRecord {
  id: string;
  userId: string;
  projectId: string;
  releaseVersion: string;
  title: string;
  scheduledDate: string;
  deploymentDate?: string;
  verificationDate?: string;
  status: 'Planned' | 'In Staging' | 'Deployed' | 'Verified' | 'Rolled Back';
  changeRequestIds: string[];
  notes: string;
}

export type ImprovementStatus = 'Idea' | 'Evaluate' | 'Prioritized' | 'Brief' | 'Converted' | 'Declined';

export interface WebsiteImprovementIdea {
  id: string;
  userId: string;
  projectId: string;
  title: string;
  description: string;
  category: string;
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
  impact: 'High' | 'Medium' | 'Low';
  effort: 'High' | 'Medium' | 'Low';
  relatedPageUrl?: string;
  relatedComponent?: string;
  relatedOpportunityId?: string;
  status: ImprovementStatus;
  createdAt: string;
  convertedRequestId?: string;
}

export interface WebExperienceActivityItem {
  id: string;
  timestamp: string;
  user: string;
  type: 'asset_upload' | 'brief_approved' | 'design_reviewed' | 'qa_failed' | 'qa_passed' | 'change_published' | 'experiment_started' | 'idea_created';
  title: string;
  description: string;
  relatedId?: string;
}
