/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useState } from 'react';
import { WorkspaceProvider, useWorkspace } from './context/WorkspaceContext.tsx';
import { Sidebar } from './components/layout/Sidebar.tsx';
import { Header } from './components/layout/Header.tsx';
import { QuickCreateModal } from './components/common/QuickCreateModal.tsx';
import { GlobalSearchModal } from './components/common/GlobalSearchModal.tsx';
import { DriveExportModal } from './components/common/DriveExportModal.tsx';
import { AuthModal } from './components/auth/AuthModal.tsx';

// Views
import { DashboardView } from './views/DashboardView.tsx';
import { ProjectsView } from './views/ProjectsView.tsx';
import { TasksView } from './views/TasksView.tsx';
import { KeywordsView } from './views/KeywordsView.tsx';
import { ContentPlannerView } from './views/ContentPlannerView.tsx';
import { TopicalMapView } from './views/TopicalMapView.tsx';
import { AuditView } from './views/AuditView.tsx';
import { PageInventoryView } from './views/PageInventoryView.tsx';
import { ResearchView } from './views/ResearchView.tsx';
import { OpportunitiesView } from './views/OpportunitiesView.tsx';
import { InternalLinkingView } from './views/InternalLinkingView.tsx';
import { ExperimentsView } from './views/ExperimentsView.tsx';
import { CompetitorView } from './views/CompetitorView.tsx';
import { PerformanceView } from './views/PerformanceView.tsx';
import { TemplatesView } from './views/TemplatesView.tsx';
import { SettingsView } from './views/SettingsView.tsx';
import { WebExperienceView } from './views/WebExperienceView.tsx';
import { ImageStudioView } from './views/ImageStudioView.tsx';
import { SearchConsoleView } from './views/SearchConsoleView.tsx';
import { SeoToolsView } from './views/SeoToolsView.tsx';


const WorkspaceShell: React.FC = () => {
  const { activeRoute } = useWorkspace();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const renderActiveView = () => {
    switch (activeRoute) {
      case 'dashboard':
        return <DashboardView />;
      case 'projects':
        return <ProjectsView />;
      case 'tasks':
        return <TasksView />;
      case 'keywords':
        return <KeywordsView />;
      case 'content':
        return <ContentPlannerView />;
      case 'topical-map':
        return <TopicalMapView />;
      case 'audit':
        return <AuditView />;
      case 'pages':
        return <PageInventoryView />;
      case 'research':
        return <ResearchView />;
      case 'opportunities':
        return <OpportunitiesView />;
      case 'internal-linking':
        return <InternalLinkingView />;
      case 'experiments':
        return <ExperimentsView />;
      case 'competitors':
        return <CompetitorView />;
      case 'performance':
        return <PerformanceView />;
      case 'search-console':
        return <SearchConsoleView />;
      case 'seo-tools':
      case 'seo-tool-technical':
      case 'seo-tool-performance':
      case 'seo-tool-keywords':
      case 'seo-tool-content':
      case 'seo-tool-visibility':
      case 'seo-tool-linking':
      case 'seo-tool-competitors':
        return <SeoToolsView />;
      case 'image-studio':
        return <ImageStudioView />;
      case 'templates':
        return <TemplatesView />;
      case 'settings':
        return <SettingsView />;
      case 'web-experience':
        return <WebExperienceView />;
      default:
        return <DashboardView />;
    }
  };

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden text-foreground">
      {/* Sidebar navigation */}
      <Sidebar mobileOpen={mobileSidebarOpen} setMobileOpen={setMobileSidebarOpen} />

      {/* Main View Area */}
      <div className="flex flex-col flex-1 h-screen min-w-0 overflow-hidden">
        <Header onOpenMobileSidebar={() => setMobileSidebarOpen(true)} />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">
            {renderActiveView()}
          </div>
        </main>
      </div>

      {/* Global Modals */}
      <QuickCreateModal />
      <GlobalSearchModal />
      <DriveExportModal />
      <AuthModal />
    </div>
  );
};

export default function App() {
  return (
    <WorkspaceProvider>
      <WorkspaceShell />
    </WorkspaceProvider>
  );
}
