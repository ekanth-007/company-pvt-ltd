import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/constants/queryKeys';
import {
  addTaskComment,
  assignTask,
  createTask,
  DEFAULT_TASKS_PAGE_SIZE,
  deleteTask,
  getTaskById,
  listReviewQueue,
  listTasks,
  reviewTask,
  updateTask,
  updateTaskStatus,
  uploadTaskAttachment,
} from '@/features/tasks/services/tasksService';

const baseTaskKeys = queryKeys.feature('tasks');

export const taskQueryKeys = {
  ...baseTaskKeys,
  comments: (id) => [...baseTaskKeys.detail(id), 'comments'],
};

/**
 * Fetch paginated/filtered tasks list for List, Kanban, or Calendar views.
 */
export function useTasksList(filters = {}, options = {}) {
  const normalizedFilters = {
    search: filters.search || '',
    status: filters.status || 'ALL',
    priority: filters.priority || 'ALL',
    assignee: filters.assignee || 'ALL',
    blockedOnly: Boolean(filters.blockedOnly),
    overdueOnly: Boolean(filters.overdueOnly),
    page: filters.page || 1,
    pageSize: filters.pageSize || DEFAULT_TASKS_PAGE_SIZE,
  };

  return useQuery({
    queryKey: taskQueryKeys.list(normalizedFilters),
    queryFn: () => listTasks(normalizedFilters),
    ...options,
  });
}

/**
 * Fetch a single task detail record by ID.
 */
export function useTaskDetail(id, options = {}) {
  return useQuery({
    queryKey: taskQueryKeys.detail(id),
    queryFn: () => getTaskById(id),
    enabled: Boolean(id) && (options.enabled ?? true),
    ...options,
  });
}

/**
 * Create a new task and invalidate all task caches.
 */
export function useCreateTaskMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;

  return useMutation({
    mutationFn: createTask,
    onSuccess: async (data, variables, context) => {
      await queryClient.invalidateQueries({ queryKey: taskQueryKeys.all });
      if (onSuccess) {
        await onSuccess(data, variables, context);
      }
    },
    ...restOptions,
  });
}

/**
 * Update an existing task and invalidate list + detail caches.
 */
export function useUpdateTaskMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;

  return useMutation({
    mutationFn: updateTask,
    onSuccess: async (data, variables, context) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: taskQueryKeys.lists() }),
        variables?.id
          ? queryClient.invalidateQueries({ queryKey: taskQueryKeys.detail(variables.id) })
          : Promise.resolve(),
      ]);
      if (onSuccess) {
        await onSuccess(data, variables, context);
      }
    },
    ...restOptions,
  });
}

/**
 * Assign or reassign a task and invalidate list + detail caches.
 */
export function useAssignTaskMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;

  return useMutation({
    mutationFn: assignTask,
    onSuccess: async (data, variables, context) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: taskQueryKeys.lists() }),
        variables?.id
          ? queryClient.invalidateQueries({ queryKey: taskQueryKeys.detail(variables.id) })
          : Promise.resolve(),
      ]);
      if (onSuccess) {
        await onSuccess(data, variables, context);
      }
    },
    ...restOptions,
  });
}

/**
 * Update task status and invalidate list + detail caches.
 */
export function useUpdateTaskStatusMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;

  return useMutation({
    mutationFn: updateTaskStatus,
    onSuccess: async (data, variables, context) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: taskQueryKeys.lists() }),
        variables?.id
          ? queryClient.invalidateQueries({ queryKey: taskQueryKeys.detail(variables.id) })
          : Promise.resolve(),
      ]);
      if (onSuccess) {
        await onSuccess(data, variables, context);
      }
    },
    ...restOptions,
  });
}

/**
 * Add an INTERNAL_ONLY or CLIENT_VISIBLE comment and invalidate task detail + list caches.
 */
export function useAddTaskCommentMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;

  return useMutation({
    mutationFn: addTaskComment,
    onSuccess: async (data, variables, context) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: taskQueryKeys.lists() }),
        variables?.id
          ? queryClient.invalidateQueries({ queryKey: taskQueryKeys.detail(variables.id) })
          : Promise.resolve(),
      ]);
      if (onSuccess) {
        await onSuccess(data, variables, context);
      }
    },
    ...restOptions,
  });
}

export function useDeleteTaskMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;

  return useMutation({
    mutationFn: (id) => deleteTask(id),
    onSuccess: async (data, variables, context) => {
      await queryClient.invalidateQueries({ queryKey: taskQueryKeys.all });
      if (onSuccess) {
        await onSuccess(data, variables, context);
      }
    },
    ...restOptions,
  });
}

export function useTaskReviewQueue(params = {}, options = {}) {
  return useQuery({
    queryKey: ['tasks', 'review-queue', params],
    queryFn: () => listReviewQueue(params),
    ...options,
  });
}

export function useReviewTaskMutation(options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: reviewTask,
    onSuccess: async (_data, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: taskQueryKeys.all }),
        queryClient.invalidateQueries({ queryKey: ['tasks', 'review-queue'] }),
        variables?.id
          ? queryClient.invalidateQueries({ queryKey: taskQueryKeys.detail(variables.id) })
          : Promise.resolve(),
      ]);
    },
    ...options,
  });
}

export function useUploadTaskAttachmentMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: uploadTaskAttachment,
    onSuccess: async (_data, variables) => {
      if (variables?.id) {
        await queryClient.invalidateQueries({ queryKey: taskQueryKeys.detail(variables.id) });
      }
    },
  });
}
