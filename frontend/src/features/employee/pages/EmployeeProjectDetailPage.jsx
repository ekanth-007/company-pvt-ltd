import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, CheckSquare, FileText, FolderKanban, Users } from 'lucide-react';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { useEmployeeProjectDetail } from '@/features/employee/hooks/useEmployeeQueries';
import { API_CONTRACT_PENDING_CODE } from '@/features/employee/services/employeeService';
import {
  formatProjectDate,
  formatProjectDateRange,
  getDocumentCategoryLabel,
  getMilestoneStatusMeta,
  getProjectStatusMeta,
} from '@/features/projects/constants/projectVocabulary';
import { formatTaskDate, getTaskStatusMeta } from '@/features/tasks/constants/taskVocabulary';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

/**
 * Employee Project Detail page (`/employee/projects/:id`).
 */
export function EmployeeProjectDetailPage() {
  const { id } = useParams();
  const detailQuery = useEmployeeProjectDetail(id);
  const data = detailQuery.data;
  const project = data?.item || null;

  useDocumentTitle(project?.name ? `${project.name} — My Projects` : 'Project Detail');

  const isContractPending = detailQuery.error?.code === API_CONTRACT_PENDING_CODE;

  if (detailQuery.isLoading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading project details">
        <Skeleton className="h-8 w-44" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (detailQuery.isError) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" asChild>
          <Link to="/employee/projects">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to My Projects</span>
          </Link>
        </Button>
        <ErrorState
          title={
            isContractPending
              ? 'Employee Project API Contract Pending'
              : 'Unable to load project details'
          }
          description={detailQuery.error.message}
          onRetry={() => detailQuery.refetch()}
        />
      </div>
    );
  }

  if (!project) {
    return (
      <EmptyState
        title="Project unavailable"
        description="This project record could not be loaded."
      />
    );
  }

  const statusMeta = getProjectStatusMeta(project.status);
  const milestones = data?.milestones || [];
  const tasks = data?.tasks || [];
  const documents = data?.documents || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="ghost" size="sm" asChild>
          <Link to="/employee/projects">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to My Projects</span>
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="info" icon={FolderKanban}>
              {project.code || 'Assigned Project'}
            </Badge>
            <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
            {project.roleOnProject ? (
              <Badge variant="neutral">Role: {project.roleOnProject}</Badge>
            ) : null}
          </div>
          <div>
            <CardTitle className="text-xl">{project.name}</CardTitle>
            <CardDescription className="mt-1">
              {project.clientName || 'Internal Engagement'} · Managed by {project.ownerName || '—'}
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {project.summary ? (
            <p className="text-sm leading-relaxed text-ink-primary">{project.summary}</p>
          ) : null}

          <div className="grid grid-cols-1 gap-4 rounded-none border border-surface-border bg-surface-canvas/50 p-4 sm:grid-cols-3">
            <div>
              <p className="text-xs font-medium text-ink-muted">Schedule</p>
              <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-navy-950">
                <Calendar className="h-4 w-4 text-brand-blue" aria-hidden="true" />
                <span>{formatProjectDateRange(project.startDate, project.targetEndDate)}</span>
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-ink-muted">Overall Progress</p>
              <p className="mt-1 text-sm font-semibold text-navy-950">
                {typeof project.progressPercent === 'number' ? `${project.progressPercent}%` : '—'}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-ink-muted">Assigned Team</p>
              <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-navy-950">
                <Users className="h-4 w-4 text-brand-blue" aria-hidden="true" />
                <span>{project.team?.length ?? 0} members</span>
              </p>
            </div>
          </div>

          {project.team?.length ? (
            <div className="space-y-2">
              <h2 className="text-xs font-semibold font-mono text-ink-muted">
                Project Team
              </h2>
              <div className="flex flex-wrap gap-2">
                {project.team.map((member) => (
                  <div
                    key={member.id || member.name}
                    className="rounded-md border border-surface-border bg-surface-white px-3 py-1.5 text-xs"
                  >
                    <span className="font-semibold text-navy-950">{member.name}</span>
                    {member.role ? (
                      <span className="ml-1.5 text-ink-muted">· {member.role}</span>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Tabs defaultValue="milestones" className="space-y-4">
        <TabsList>
          <TabsTrigger value="milestones">Milestones ({milestones.length})</TabsTrigger>
          <TabsTrigger value="tasks">Assigned Tasks ({tasks.length})</TabsTrigger>
          <TabsTrigger value="documents">Documents ({documents.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="milestones">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Project Milestones</CardTitle>
              <CardDescription>
                Server-authorized milestones and target delivery dates.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {milestones.length === 0 ? (
                <EmptyState
                  title="No milestones available"
                  description="No milestone records are attached to this project."
                  className="py-6"
                />
              ) : (
                <ul className="space-y-3">
                  {milestones.map((ms) => {
                    const msMeta = getMilestoneStatusMeta(ms.status);
                    return (
                      <li
                        key={ms.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-none border border-surface-border bg-surface-canvas/50 p-3.5"
                      >
                        <div className="space-y-1">
                          <p className="text-sm font-semibold text-navy-950">{ms.title}</p>
                          <p className="text-xs text-ink-muted">
                            Due {formatProjectDate(ms.dueDate)} · Progress{' '}
                            {typeof ms.progressPercent === 'number'
                              ? `${ms.progressPercent}%`
                              : '—'}
                          </p>
                        </div>
                        <Badge variant={msMeta.variant}>{msMeta.label}</Badge>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="tasks">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Your Tasks on This Project</CardTitle>
              <CardDescription>
                Open a task to update permitted status or post a comment.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {tasks.length === 0 ? (
                <EmptyState
                  title="No tasks assigned on this project"
                  description="You currently have no assigned tasks for this engagement."
                  className="py-6"
                />
              ) : (
                <ul className="space-y-3">
                  {tasks.map((task) => {
                    const tMeta = getTaskStatusMeta(task.status);
                    return (
                      <li
                        key={task.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-none border border-surface-border bg-surface-white p-3.5"
                      >
                        <div className="space-y-1">
                          <Link
                            to={`/employee/tasks/${task.id}`}
                            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-blue hover:text-navy-800 hover:underline"
                          >
                            <CheckSquare className="h-4 w-4" aria-hidden="true" />
                            <span>{task.title}</span>
                          </Link>
                          <p className="text-xs text-ink-muted">
                            Due {formatTaskDate(task.dueDate)}
                          </p>
                        </div>
                        <Badge variant={tMeta.variant}>{tMeta.label}</Badge>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="documents">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base">Authorized Project Documents</CardTitle>
                <CardDescription>Documents shared with your project team scope.</CardDescription>
              </div>
              <Button variant="outline" size="sm" asChild>
                <Link to="/employee/documents">All Documents</Link>
              </Button>
            </CardHeader>
            <CardContent>
              {documents.length === 0 ? (
                <EmptyState
                  title="No project documents available"
                  description="No authorized documents are linked to this project."
                  className="py-6"
                />
              ) : (
                <ul className="space-y-3">
                  {documents.map((doc) => (
                    <li
                      key={doc.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-none border border-surface-border bg-surface-canvas/50 p-3.5"
                    >
                      <div className="space-y-1">
                        <p className="flex items-center gap-1.5 text-sm font-semibold text-navy-950">
                          <FileText className="h-4 w-4 text-brand-blue" aria-hidden="true" />
                          <span>{doc.title}</span>
                        </p>
                        <p className="text-xs text-ink-muted">
                          {doc.fileName} · {getDocumentCategoryLabel(doc.category)} · {doc.version}
                        </p>
                      </div>
                      <Badge variant="neutral">{doc.fileSizeLabel || 'Document'}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
