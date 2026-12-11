/**
 * Topical Map Workspace View
 * Visual and accessible tree graph of pillar pages, topic clusters, supporting articles & commercial intent
 */
import React, { useState } from 'react';
import {
  Network,
  Plus,
  Layers,
  FileText,
  ShoppingCart,
  ChevronRight,
  ChevronDown,
  ExternalLink,
  BookOpen,
  Eye,
  KeyRound
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.tsx';
import { TopicNode } from '../types/seo.ts';

export const TopicalMapView: React.FC = () => {
  const { topicNodes, saveTopicNodes, activeProject, language, isRtl } = useWorkspace();
  const [viewMode, setViewMode] = useState<'visual' | 'tree'>('visual');
  const [selectedNode, setSelectedNode] = useState<TopicNode | null>(topicNodes[0] || null);

  const rootNodes = topicNodes.filter(n => !n.parentId);
  const getChildren = (parentId: string) => topicNodes.filter(n => n.parentId === parentId);

  const getNodeColor = (type: TopicNode['type']) => {
    switch (type) {
      case 'pillar':
        return 'bg-primary text-primary-foreground border-primary';
      case 'cluster':
        return 'bg-emerald-500/10 text-emerald-800 dark:text-emerald-200 border-emerald-500/30';
      case 'article':
        return 'bg-blue-500/10 text-blue-800 dark:text-blue-200 border-blue-500/30';
      case 'commercial':
        return 'bg-purple-500/10 text-purple-800 dark:text-purple-200 border-purple-500/30';
      default:
        return 'bg-muted text-muted-foreground border-border';
    }
  };

  const getNodeIcon = (type: TopicNode['type']) => {
    switch (type) {
      case 'pillar':
        return Network;
      case 'cluster':
        return Layers;
      case 'article':
        return FileText;
      case 'commercial':
        return ShoppingCart;
      default:
        return Network;
    }
  };

  const handleAddNode = () => {
    const title = prompt('Enter Topic Title:');
    if (!title) return;
    const type = prompt('Type (pillar, cluster, article, commercial):', 'article') as TopicNode['type'];
    const volume = Number(prompt('Estimated monthly search volume:', '5000')) || 0;

    const newNode: TopicNode = {
      id: `node-${Date.now()}`,
      title,
      type: type || 'article',
      volume,
      parentId: selectedNode?.id || 'node-root',
    };

    saveTopicNodes([...topicNodes, newNode]);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
        <div>
          <h1 className="text-lg font-bold text-foreground">
            {language === 'fa' ? 'نقشه تاپیکال و کلاسترهای موضوعی' : 'Topical Map & Entity Clusters'}
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {language === 'fa'
              ? 'معماری محتوایی هرمی: صفحات پیلار، کلاسترهای فرعی، مقالات آموزشی و صفحات فرود تجاری'
              : 'Topical authority architecture: Pillar pages, topic clusters, supporting articles & commercial intent.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center border border-border rounded p-0.5 bg-card">
            <button
              onClick={() => setViewMode('visual')}
              className={`px-2 py-1 text-xs font-medium rounded ${
                viewMode === 'visual' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'
              }`}
            >
              Visual Graph
            </button>
            <button
              onClick={() => setViewMode('tree')}
              className={`px-2 py-1 text-xs font-medium rounded ${
                viewMode === 'tree' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'
              }`}
            >
              Tree Hierarchy
            </button>
          </div>

          <button
            onClick={handleAddNode}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground hover:bg-primary/90 rounded text-xs font-medium shadow-xs transition-colors shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{language === 'fa' ? 'افزودن نود جدید' : 'Add Node'}</span>
          </button>
        </div>
      </div>

      {/* Main Graph Area & Detail Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Canvas / Tree View (2 cols) */}
        <div className="lg:col-span-2 p-5 rounded-lg bg-card border border-border shadow-xs min-h-[500px] overflow-auto">
          {viewMode === 'visual' ? (
            <div className="space-y-8 select-none">
              {/* Root Pillar */}
              {rootNodes.map(root => {
                const Icon = getNodeIcon(root.type);
                const clusters = getChildren(root.id);

                return (
                  <div key={root.id} className="space-y-6">
                    {/* Root Node Box */}
                    <div className="flex justify-center">
                      <div
                        onClick={() => setSelectedNode(root)}
                        className={`p-3.5 rounded-lg border shadow-sm cursor-pointer transition-all hover:scale-105 max-w-xs text-center ${getNodeColor(
                          root.type
                        )} ${selectedNode?.id === root.id ? 'ring-2 ring-primary ring-offset-2' : ''}`}
                      >
                        <div className="flex items-center justify-center gap-1.5 font-bold text-xs mb-1">
                          <Icon className="w-4 h-4" />
                          <span>{root.title}</span>
                        </div>
                        <span className="text-[10px] opacity-80 font-mono">
                          Pillar Core • Vol: {root.volume?.toLocaleString()}
                        </span>
                      </div>
                    </div>

                    {/* Connecting line */}
                    <div className="w-px h-6 bg-border mx-auto" />

                    {/* Topic Clusters Row */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                      {clusters.map(cluster => {
                        const ClusterIcon = getNodeIcon(cluster.type);
                        const leaves = getChildren(cluster.id);

                        return (
                          <div key={cluster.id} className="space-y-3">
                            <div
                              onClick={() => setSelectedNode(cluster)}
                              className={`p-3 rounded-lg border shadow-xs cursor-pointer transition-all hover:scale-102 ${getNodeColor(
                                cluster.type
                              )} ${selectedNode?.id === cluster.id ? 'ring-2 ring-primary ring-offset-2' : ''}`}
                            >
                              <div className="flex items-center gap-1.5 font-bold text-xs mb-1">
                                <ClusterIcon className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">{cluster.title}</span>
                              </div>
                              <div className="text-[10px] opacity-80 font-mono">
                                Cluster • Vol: {cluster.volume?.toLocaleString()}
                              </div>
                            </div>

                            {/* Leaf Nodes (Articles & Commercial) */}
                            {leaves.length > 0 && (
                              <div className="space-y-1.5 ps-2 border-s-2 border-border/80">
                                {leaves.map(leaf => {
                                  const LeafIcon = getNodeIcon(leaf.type);
                                  return (
                                    <div
                                      key={leaf.id}
                                      onClick={() => setSelectedNode(leaf)}
                                      className={`p-2 rounded border text-[11px] cursor-pointer transition-all hover:scale-102 ${getNodeColor(
                                        leaf.type
                                      )} ${selectedNode?.id === leaf.id ? 'ring-2 ring-primary ring-offset-1' : ''}`}
                                    >
                                      <div className="flex items-center gap-1.5 font-medium truncate">
                                        <LeafIcon className="w-3 h-3 shrink-0" />
                                        <span className="truncate">{leaf.title}</span>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* Accessible Tree Hierarchy View */
            <div className="space-y-2 text-xs font-mono">
              {rootNodes.map(root => (
                <div key={root.id} className="space-y-1">
                  <div
                    onClick={() => setSelectedNode(root)}
                    className="p-2 rounded bg-primary/10 border border-primary/20 text-primary font-bold cursor-pointer"
                  >
                    📂 [PILLAR] {root.title} ({root.volume?.toLocaleString()} vol)
                  </div>
                  <div className="ps-4 space-y-1">
                    {getChildren(root.id).map(cluster => (
                      <div key={cluster.id} className="space-y-1">
                        <div
                          onClick={() => setSelectedNode(cluster)}
                          className="p-1.5 rounded bg-muted/60 border border-border text-foreground font-semibold cursor-pointer"
                        >
                          └── 📁 [CLUSTER] {cluster.title}
                        </div>
                        <div className="ps-4 space-y-1">
                          {getChildren(cluster.id).map(leaf => (
                            <div
                              key={leaf.id}
                              onClick={() => setSelectedNode(leaf)}
                              className="p-1 rounded hover:bg-muted text-muted-foreground cursor-pointer flex items-center gap-1"
                            >
                              <span>└── 📄 [{leaf.type.toUpperCase()}] {leaf.title}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Node Inspector Panel */}
        <div className="p-4 rounded-lg bg-card border border-border shadow-xs space-y-4 text-xs">
          <div className="border-b border-border pb-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Node Inspector
            </span>
            <h3 className="text-sm font-bold text-foreground mt-0.5">
              {selectedNode?.title || 'Select a topic node'}
            </h3>
          </div>

          {selectedNode ? (
            <div className="space-y-3">
              <div>
                <span className="text-muted-foreground block text-[10px]">Node Type:</span>
                <span className="font-semibold text-foreground capitalize">{selectedNode.type}</span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[10px]">Search Volume Potential:</span>
                <span className="font-mono text-foreground font-bold">
                  {selectedNode.volume ? selectedNode.volume.toLocaleString() : 'N/A'}
                </span>
              </div>
              {selectedNode.url && (
                <div>
                  <span className="text-muted-foreground block text-[10px]">Associated URL:</span>
                  <a
                    href={selectedNode.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary hover:underline font-mono dir-ltr truncate block"
                  >
                    {selectedNode.url}
                  </a>
                </div>
              )}
              <div className="pt-3 border-t border-border">
                <span className="text-[11px] text-muted-foreground block mb-2">
                  Topical Role in Strategy:
                </span>
                <p className="p-2.5 bg-muted/30 rounded border border-border text-[11px] text-foreground leading-relaxed">
                  {selectedNode.type === 'pillar'
                    ? 'Broad authoritative hub defining the core entity. Channels link equity downward to clusters.'
                    : selectedNode.type === 'cluster'
                    ? 'Specific subtopic group addressing a major thematic angle with concentrated internal linking.'
                    : selectedNode.type === 'article'
                    ? 'Supporting educational content answering long-tail questions and funneling traffic to purchase.'
                    : 'High-intent transactional commercial landing page built for maximum conversion.'}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-muted-foreground">Click any node on the graph to inspect its parameters.</p>
          )}
        </div>
      </div>
    </div>
  );
};
