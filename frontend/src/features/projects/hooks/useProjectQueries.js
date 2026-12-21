import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createProject,
  createProjectMilestone,
  deleteDocument,
  deleteProject,
  getProject,
  listDocuments,
  listProjectActivity,
  listProjectDocuments,
  listProjectMilestones,
  listProjects,
  registerDocumentMetadata,
  toggleDocumentVisibility,
  updateProject,
  updateProjectMilestone,
  uploadDocumentFile,
} from '@/features/projects/services/projectsService';
import { queryKeys } from '@/lib/constants/queryKeys';

export const PROJECTS_QUERY_KEYS = Object.freeze({
  projects: queryKeys.feature('projects'),
  milestones: queryKeys.feature('project-milestones'),
  activity: queryKeys.feature('project-activity'),
  projectDocuments: queryKeys.feature('project-documents'),
  documents: queryKeys.feature('documents'),
});

/**
 * Fetch paginated, filtered project delivery records.
 */
export function useProjectsList(params = {}, options = {}) {
  return useQuery({
    queryKey: PROJECTS_QUERY_KEYS.projects.list(params),
    queryFn: () => listProjects(params),
    ...options,
  });
}

/**
 * Fetch single project detail record.
 */
export function useProjectDetail(id, options = {}) {
  return useQuery({
    queryKey: PROJECTS_QUERY_KEYS.projects.detail(id),
    queryFn: () => getProject(id),
    enabled: Boolean(id) && (options.enabled ?? true),
    ...options,
  });
}

/**
 * Fetch milestones for a project.
 */
export function useProjectMilestones(projectId, params = {}, options = {}) {
  return useQuery({
    queryKey: PROJECTS_QUERY_KEYS.milestones.list({ projectId, ...params }),
    queryFn: () => listProjectMilestones(projectId, params),
    enabled: Boolean(projectId) && (options.enabled ?? true),
    ...options,
  });
}

/**
 * Fetch chronological activity feed for a project.
 */
export function useProjectActivity(projectId, params = {}, options = {}) {
  return useQuery({
    queryKey: PROJECTS_QUERY_KEYS.activity.list({ projectId, ...params }),
    queryFn: () => listProjectActivity(projectId, params),
    enabled: Boolean(projectId) && (options.enabled ?? true),
    ...options,
  });
}

/**
 * Fetch deliverables and documents scoped to a project.
 */
export function useProjectDocuments(projectId, params = {}, options = {}) {
  return useQuery({
    queryKey: PROJECTS_QUERY_KEYS.projectDocuments.list({ projectId, ...params }),
    queryFn: () => listProjectDocuments(projectId, params),
    enabled: Boolean(projectId) && (options.enabled ?? true),
    ...options,
  });
}

/**
 * Fetch global role-authorized documents & deliverables for `/admin/documents`.
 */
export function useDocumentsLibrary(params = {}, options = {}) {
  return useQuery({
    queryKey: PROJECTS_QUERY_KEYS.documents.list(params),
    queryFn: () => listDocuments(params),
    ...options,
  });
}

/**
 * Create a new project and invalidate project list queries.
 */
export function useCreateProjectMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => createProject(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEYS.projects.all });
    },
  });
}

/**
 * Update a project and invalidate project detail, list, and activity caches.
 */
export function useUpdateProjectMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => updateProject(id, payload),
    onSuccess: async (_data, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEYS.projects.all }),
        queryClient.invalidateQueries({
          queryKey: PROJECTS_QUERY_KEYS.projects.detail(variables.id),
        }),
        queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEYS.activity.all }),
      ]);
    },
  });
}

/**
 * Create a milestone within a project and invalidate milestones, project detail/lists, and activity.
 */
export function useCreateMilestoneMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ projectId, payload }) => createProjectMilestone(projectId, payload),
    onSuccess: async (_data, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEYS.milestones.all }),
        queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEYS.projects.lists() }),
        queryClient.invalidateQueries({
          queryKey: PROJECTS_QUERY_KEYS.projects.detail(variables.projectId),
        }),
        queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEYS.activity.all }),
      ]);
    },
  });
}

/**
 * Update a milestone and invalidate milestones, project detail/lists, and activity.
 */
export function useUpdateMilestoneMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ projectId, milestoneId, payload }) =>
      updateProjectMilestone(projectId, milestoneId, payload),
    onSuccess: async (_data, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEYS.milestones.all }),
        queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEYS.projects.lists() }),
        queryClient.invalidateQueries({
          queryKey: PROJECTS_QUERY_KEYS.projects.detail(variables.projectId),
        }),
        queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEYS.activity.all }),
      ]);
    },
  });
}

/**
 * Register document/deliverable metadata and invalidate document, project-document, and activity caches.
 */
export function useRegisterDocumentMetadataMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) =>
      payload instanceof FormData ? uploadDocumentFile(payload) : registerDocumentMetadata(payload),
    onSuccess: async (_data, variables) => {
      const invalidations = [
        queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEYS.documents.all }),
        queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEYS.projectDocuments.all }),
        queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEYS.activity.all }),
      ];
      const projectId = variables instanceof FormData ? variables.get('projectId') : variables?.projectId;
      if (projectId) {
        invalidations.push(
          queryClient.invalidateQueries({
            queryKey: PROJECTS_QUERY_KEYS.projects.detail(projectId),
          })
        );
      }
      await Promise.all(invalidations);
    },
  });
}

export function useDeleteProjectMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => deleteProject(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEYS.projects.all });
    },
  });
}

export function useDeleteDocumentMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => deleteDocument(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEYS.documents.all }),
        queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEYS.projectDocuments.all }),
        queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEYS.activity.all }),
      ]);
    },
  });
}

export function useToggleDocumentVisibilityMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, visibilityScope }) => toggleDocumentVisibility(id, visibilityScope),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEYS.documents.all }),
        queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEYS.projectDocuments.all }),
        queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEYS.activity.all }),
      ]);
    },
  });
}
