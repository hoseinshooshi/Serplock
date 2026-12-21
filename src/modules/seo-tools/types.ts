export interface SeoToolCapabilities {
  contentAnalyzer: boolean;
  pageSpeedConfigured: boolean;
  keywordSuggestionsAvailable: boolean;
  seoWorkerConfigured: boolean;
  providers: {
    pageSpeed: 'configured' | 'not-configured';
    keywordSuggestions: 'available' | 'unavailable';
    seoWorker: 'configured' | 'not-configured';
  };
}

export interface SeoCrawlJob {
  id: string;
  userId: string;
  projectId: string;
  status: 'Queued' | 'Processing' | 'Completed' | 'Failed' | 'Cancelled';
  createdAt: string;
  updatedAt: string;
  progress: { pagesCrawled: number; pagesDiscovered: number; currentUrl?: string };
  result?: Record<string, unknown> | null;
  error?: string | null;
}

export interface PersistedSeoToolRun {
  id: string;
  userId: string;
  projectId: string;
  toolId: string;
  runAt: string;
  status: 'Completed' | 'Failed';
  inputSummary: string;
  resultSummary: Record<string, unknown>;
  sourceMetadata: Array<{ name: string; url: string; license: string; integrationType: string }>;
}
