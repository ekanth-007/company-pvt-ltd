import { Building2, FolderKanban, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Label } from '@/components/ui/Label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import { cn } from '@/lib/utils/cn';

/**
 * Accessible client-visible boundary indicator and optional organization/project switcher bar.
 * Communicates that views are strictly scoped to client-approved records without exposing
 * internal-only terminology or staff sections.
 */
export function ClientBoundaryNotice({
  title = 'Client-Visible Engagement Scope',
  description = 'Only client-approved project milestones, shared deliverables, commercial records, and support updates scoped to your organization are displayed here.',
  organizations = [],
  projects = [],
  selectedOrganizationId = '',
  selectedProjectId = '',
  onOrganizationChange,
  onProjectChange,
  className,
}) {
  const showOrgSwitcher = Boolean(onOrganizationChange) && organizations.length > 1;
  const showProjectSwitcher = Boolean(onProjectChange) && projects.length > 1;
  const hasSwitcher = showOrgSwitcher || showProjectSwitcher;

  return (
    <section
      aria-label="Client-visible scope and workspace switcher"
      className={cn(
        'rounded-none border border-brand-teal/30 bg-brand-teal/5 p-4',
        className
      )}
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-none bg-brand-teal/15 text-teal-900">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-semibold text-navy-950">{title}</h2>
              <Badge variant="success">Client-Visible Only</Badge>
            </div>
            <p className="text-xs leading-relaxed text-ink-muted">{description}</p>
          </div>
        </div>

        {hasSwitcher ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:shrink-0 lg:min-w-[420px]">
            {showOrgSwitcher ? (
              <div className="space-y-1">
                <Label
                  htmlFor="client-org-switcher"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-navy-950"
                >
                  <Building2 className="h-3.5 w-3.5 text-brand-teal" aria-hidden="true" />
                  <span>Organization</span>
                </Label>
                <Select
                  value={selectedOrganizationId || organizations[0]?.id || ''}
                  onValueChange={onOrganizationChange}
                >
                  <SelectTrigger id="client-org-switcher" aria-label="Switch organization">
                    <SelectValue placeholder="Select organization" />
                  </SelectTrigger>
                  <SelectContent>
                    {organizations.map((org) => (
                      <SelectItem key={org.id} value={org.id}>
                        {org.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}

            {showProjectSwitcher ? (
              <div className="space-y-1">
                <Label
                  htmlFor="client-project-switcher"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-navy-950"
                >
                  <FolderKanban className="h-3.5 w-3.5 text-brand-blue" aria-hidden="true" />
                  <span>Active Project</span>
                </Label>
                <Select
                  value={selectedProjectId || projects[0]?.id || ''}
                  onValueChange={onProjectChange}
                >
                  <SelectTrigger id="client-project-switcher" aria-label="Switch active project">
                    <SelectValue placeholder="Select project" />
                  </SelectTrigger>
                  <SelectContent>
                    {projects.map((project) => (
                      <SelectItem key={project.id} value={project.id}>
                        {project.code ? `${project.code} — ${project.name}` : project.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
