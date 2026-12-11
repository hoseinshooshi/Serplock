/**
 * Internal Linking Manager View
 * Anchor text optimization, contextual links, cluster bridge mapping & orphan avoidance
 */
import React, { useState, useMemo } from 'react';
import {
  Link2,
  Plus,
  Search,
  ExternalLink,
  Trash2,
  CheckCircle,
  AlertTriangle,
  ArrowRight
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.tsx';
import { InternalLink } from '../types/seo.ts';

export const InternalLinkingView: React.FC = () => {
  const {
    internalLinks,
    activeProject,
    saveInternalLink,
    deleteInternalLink,
    pages,
    language,
    isRtl,
  } = useWorkspace();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const projectLinks = useMemo(
    () => internalLinks.filter(l => !activeProject || l.projectId === activeProject.id),
    [internalLinks, activeProject]
  );

  const filtered = projectLinks.filter(l => {
    const matchSearch =
      search === '' ||
      l.anchorText.toLowerCase().includes(search.toLowerCase()) ||
      l.sourceUrl.toLowerCase().includes(search.toLowerCase()) ||
      l.destinationUrl.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'all' || l.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
        <div>
          <h1 className="text-lg font-bold text-foreground">
            {language === 'fa' ? 'مدیریت و مهندسی لینک‌سازی داخلی' : 'Internal Linking Manager'}
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {language === 'fa'
              ? 'توزیع اعتبار (PageRank)، متن لنگر (Anchor Text)، هدایت از مقالات به صفحات فروش و پیشگیری از صفحات بدون لینک'
              : 'Equity distribution, contextual anchor texts, and cluster cross-linking opportunities.'}
          </p>
        </div>

        <button
          onClick={() => {
            const source = prompt('Source URL (Page with link):');
            const dest = prompt('Destination URL (Target page):');
            const anchor = prompt('Anchor Text:');
            if (source && dest && anchor) {
              saveInternalLink({
                sourceUrl: source,
                destinationUrl: dest,
                anchorText: anchor,
                linkType: 'Contextual In-Content',
                status: 'Proposed',
                reason: 'Pass equity to target commercial page',
              });
            }
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground hover:bg-primary/90 rounded text-xs font-medium shadow-xs transition-colors shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{language === 'fa' ? 'ثبت لینک جدید' : 'New Internal Link'}</span>
        </button>
      </div>

      {/* Table */}
      <div className="bg-card border border-border rounded-lg shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead className="bg-muted/50 border-b border-border text-muted-foreground uppercase text-[10px] font-semibold tracking-wider">
              <tr>
                <th className="px-4 py-3">{language === 'fa' ? 'متن لنگر (Anchor Text)' : 'Anchor Text'}</th>
                <th className="px-3 py-3">{language === 'fa' ? 'صفحه مبدأ (Source)' : 'Source URL'}</th>
                <th className="px-3 py-3">{language === 'fa' ? 'صفحه مقصد (Target)' : 'Destination URL'}</th>
                <th className="px-3 py-3">{language === 'fa' ? 'نوع لینک' : 'Link Type'}</th>
                <th className="px-3 py-3">{language === 'fa' ? 'وضعیت' : 'Status'}</th>
                <th className="px-3 py-3 text-end">{language === 'fa' ? 'اقدامات' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map(link => (
                <tr key={link.id} className="hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3 font-semibold text-foreground">
                    "{link.anchorText}"
                  </td>
                  <td className="px-3 py-3 font-mono text-[11px] dir-ltr text-muted-foreground truncate max-w-xs">
                    <a href={link.sourceUrl} target="_blank" rel="noreferrer" className="hover:text-primary">
                      {link.sourceUrl}
                    </a>
                  </td>
                  <td className="px-3 py-3 font-mono text-[11px] dir-ltr text-primary truncate max-w-xs font-medium">
                    <a href={link.destinationUrl} target="_blank" rel="noreferrer" className="hover:underline">
                      {link.destinationUrl}
                    </a>
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap text-muted-foreground">
                    {link.linkType}
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <span
                      className={`text-[10px] font-medium px-2 py-0.5 rounded ${
                        link.status === 'Verified'
                          ? 'bg-emerald-500/10 text-emerald-700'
                          : link.status === 'Implemented'
                          ? 'bg-blue-500/10 text-blue-700'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {link.status}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-end whitespace-nowrap">
                    <button
                      onClick={() => deleteInternalLink(link.id)}
                      className="p-1 text-muted-foreground hover:text-destructive rounded"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
