/**
 * Templates Library Workspace View
 * Reusable checklists, content brief outlines, and technical audit workflows
 */
import React, { useState } from 'react';
import {
  Library,
  Plus,
  CheckSquare,
  FileText,
  Copy,
  Trash2,
  CheckCircle,
  ExternalLink
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.tsx';
import { ChecklistTemplate } from '../types/seo.ts';

export const TemplatesView: React.FC = () => {
  const { checklistTemplates, saveTask, activeProjectId, language, isRtl } = useWorkspace();
  const [selectedTemplate, setSelectedTemplate] = useState<ChecklistTemplate | null>(checklistTemplates[0] || null);

  const handleApplyToNewTask = async (template: ChecklistTemplate) => {
    const taskId = `task-from-tmpl-${Date.now()}`;
    await saveTask({
      id: taskId,
      title: `${template.name} Execution`,
      description: template.description,
      category: template.category,
      checklist: template.items.map((it, idx) => ({
        id: `item-${Date.now()}-${idx}`,
        text: it.title,
        completed: false,
        required: it.required,
      })),
      status: 'To Do',
      priority: 'Medium',
    });
    alert(language === 'fa' ? 'الگو به عنوان یک وظیفه جدید اعمال شد!' : 'Checklist template applied to a new task!');
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
        <div>
          <h1 className="text-lg font-bold text-foreground">
            {language === 'fa' ? 'کتابخانه الگوهای سئو و چک‌لیست‌ها' : 'Templates & Workflows Library'}
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {language === 'fa'
              ? 'الگوهای آماده برای ممیزی فنی، انتشار محتوا، مهاجرت سایت و کنترل کیفیت'
              : 'Standardized operational procedures, launch checklists, and repeatable audit processes.'}
          </p>
        </div>
      </div>

      {/* Grid of Templates */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {checklistTemplates.map(tmpl => (
          <div
            key={tmpl.id}
            className="p-4 rounded-lg bg-card border border-border hover:border-primary/40 transition-all shadow-xs flex flex-col justify-between space-y-3 text-xs"
          >
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-primary/10 text-primary">
                  {tmpl.category}
                </span>
                <span className="text-[10px] text-muted-foreground font-mono">
                  {tmpl.items.length} steps
                </span>
              </div>

              <h3 className="font-bold text-foreground text-sm">{tmpl.name}</h3>
              <p className="text-xs text-muted-foreground line-clamp-2 mt-1 leading-relaxed">
                {tmpl.description}
              </p>

              <div className="mt-3 space-y-1.5 p-2 rounded bg-muted/30 border border-border">
                {tmpl.items.slice(0, 4).map((it, i) => (
                  <div key={i} className="flex items-center gap-1.5 text-[11px] text-foreground truncate">
                    <CheckCircle className="w-3 h-3 text-primary shrink-0" />
                    <span className="truncate">{it.title}</span>
                  </div>
                ))}
                {tmpl.items.length > 4 && (
                  <div className="text-[10px] text-muted-foreground ps-4">
                    +{tmpl.items.length - 4} more checklist items...
                  </div>
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-border flex items-center justify-between">
              <button
                onClick={() => handleApplyToNewTask(tmpl)}
                className="flex items-center gap-1 text-primary hover:underline font-semibold"
              >
                <CheckSquare className="w-3.5 h-3.5" />
                <span>{language === 'fa' ? 'اعمال در قالب تسک جدید' : 'Create Task from Template'}</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
