import { http } from '@/services/api/http';

export const API_CONTRACT_PENDING_CODE = 'API_CONTRACT_PENDING';
export const DEFAULT_PROJECTS_PAGE_SIZE = 5;
export const DEFAULT_DOCUMENTS_PAGE_SIZE = 6;

const PROJECTS_ENV_KEYS = Object.freeze({
  projects: 'VITE_PROJECTS_ENDPOINT',
  documents: 'VITE_DOCUMENTS_ENDPOINT',
});

function readEnvPath(key) {
  const value = import.meta.env?.[key];
  return typeof value === 'string' ? value.trim().replace(/\/+$/, '') : '';
}

/**
 * Inspect configured Phase 6 project & document endpoints.
 */
export function getProjectsConfig() {
  const projectsEndpoint = readEnvPath(PROJECTS_ENV_KEYS.projects);
  const documentsEndpoint = readEnvPath(PROJECTS_ENV_KEYS.documents);

  return {
    projectsEndpoint,
    documentsEndpoint,
    hasProjectsContract: Boolean(projectsEndpoint),
    hasDocumentsContract: Boolean(documentsEndpoint),
  };
}

function createApiContractPendingError(moduleLabel, envVarName) {
  const error = new Error(
    `API_CONTRACT_PENDING: ${moduleLabel} endpoint is not configured (${envVarName}).`
  );
  error.status = null;
  error.code = API_CONTRACT_PENDING_CODE;
  error.envVar = envVarName;
  error.fieldErrors = null;
  error.isNetworkError = false;
  error.isUnauthorized = false;
  error.isForbidden = false;
  error.isSessionExpired = false;
  error.isConfigurationError = true;
  return error;
}

function createUnsupportedCapabilityError(actionLabel) {
  const error = new Error(
    `${actionLabel} is disabled because backend authorization capability is not granted.`
  );
  error.status = 403;
  error.code = 'CAPABILITY_UNSUPPORTED';
  error.fieldErrors = null;
  error.isForbidden = true;
  error.isConfigurationError = false;
  return error;
}

function normalizeVisibilityScope(scope) {
  const upper = String(scope || '')
    .trim()
    .toUpperCase();
  return upper === 'CLIENT_VISIBLE' ? 'CLIENT_VISIBLE' : 'INTERNAL_ONLY';
}

/**
 * Partition records into explicit `CLIENT_VISIBLE` and `INTERNAL_ONLY` collections
 * so UI components never conflate client-facing deliverables with internal staff records.
 */
export function partitionByVisibility(items = []) {
  const clientVisibleItems = [];
  const internalOnlyItems = [];

  for (const item of items) {
    const scope = normalizeVisibilityScope(item?.visibilityScope);
    if (scope === 'CLIENT_VISIBLE') {
      clientVisibleItems.push({ ...item, visibilityScope: 'CLIENT_VISIBLE' });
    } else {
      internalOnlyItems.push({ ...item, visibilityScope: 'INTERNAL_ONLY' });
    }
  }

  return { clientVisibleItems, internalOnlyItems };
}

function normalizeProjectCapabilities(rawCaps, defaults = {}) {
  const caps = rawCaps && typeof rawCaps === 'object' ? rawCaps : {};
  return {
    canCreate: caps.canCreate !== undefined ? Boolean(caps.canCreate) : Boolean(defaults.canCreate),
    canUpdate: caps.canUpdate !== undefined ? Boolean(caps.canUpdate) : Boolean(defaults.canUpdate),
    canManageMilestones:
      caps.canManageMilestones !== undefined
        ? Boolean(caps.canManageMilestones)
        : Boolean(defaults.canManageMilestones ?? defaults.canUpdate),
  };
}

function normalizeDocumentCapabilities(rawCaps, defaults = {}) {
  const caps = rawCaps && typeof rawCaps === 'object' ? rawCaps : {};
  return {
    canPreview:
      caps.canPreview !== undefined ? Boolean(caps.canPreview) : Boolean(defaults.canPreview),
    canDownload:
      caps.canDownload !== undefined ? Boolean(caps.canDownload) : Boolean(defaults.canDownload),
    canUploadMetadata:
      caps.canUploadMetadata !== undefined
        ? Boolean(caps.canUploadMetadata)
        : Boolean(defaults.canUploadMetadata),
    canToggleVisibility:
      caps.canToggleVisibility !== undefined
        ? Boolean(caps.canToggleVisibility)
        : Boolean(defaults.canToggleVisibility),
  };
}

function normalizeListPayload(
  rawPayload,
  params = {},
  defaultPageSize = DEFAULT_PROJECTS_PAGE_SIZE
) {
  const data = rawPayload && typeof rawPayload === 'object' ? rawPayload : {};
  const rawItems = Array.isArray(rawPayload)
    ? rawPayload
    : Array.isArray(data.items)
      ? data.items
      : Array.isArray(data.content)
        ? data.content
        : Array.isArray(data.data)
          ? data.data
          : [];

  const pageSize = Number(
    data.pagination?.pageSize ?? data.pageSize ?? data.size ?? params.pageSize ?? defaultPageSize
  );
  const totalItems = Number(
    data.pagination?.totalItems ??
      data.totalItems ??
      data.totalElements ??
      data.total ??
      rawItems.length
  );
  const totalPages = Math.max(
    1,
    Number(
      data.pagination?.totalPages ??
        data.totalPages ??
        Math.ceil(totalItems / Math.max(1, pageSize))
    )
  );
  const page = Math.min(
    Math.max(
      1,
      Number(
        data.pagination?.page ??
          data.page ??
          (data.number !== undefined ? data.number + 1 : (params.page ?? 1))
      )
    ),
    totalPages
  );

  return {
    data,
    items: rawItems,
    pagination: {
      page,
      pageSize,
      totalItems,
      totalPages,
    },
  };
}

// ---------------------------------------------------------------------------
// Projects List, Detail, Create & Update
// ---------------------------------------------------------------------------

/**
 * List projects with search, status, client filter, and pagination.
 */
export async function listProjects(params = {}) {
  const { projectsEndpoint } = getProjectsConfig();
  if (!projectsEndpoint) {
    throw createApiContractPendingError('Projects', PROJECTS_ENV_KEYS.projects);
  }

  const response = await http.get(projectsEndpoint, { params });
  const normalized = normalizeListPayload(response?.data, params, DEFAULT_PROJECTS_PAGE_SIZE);
  const clients = Array.isArray(normalized.data.filters?.clients)
    ? normalized.data.filters.clients
    : Array.from(new Set(normalized.items.map((item) => item.clientName).filter(Boolean))).sort();

  return {
    items: normalized.items,
    pagination: normalized.pagination,
    filters: { clients },
    capabilities: normalizeProjectCapabilities(normalized.data.capabilities, {
      canCreate: true,
      canUpdate: true,
      canManageMilestones: true,
    }),
    mode: 'api',
  };
}

/**
 * Fetch a single project detail record.
 */
export async function getProject(id) {
  const { projectsEndpoint } = getProjectsConfig();
  if (!projectsEndpoint) {
    throw createApiContractPendingError('Projects', PROJECTS_ENV_KEYS.projects);
  }

  const response = await http.get(`${projectsEndpoint}/${id}`);
  const data = response?.data && typeof response.data === 'object' ? response.data : {};
  const item = data.item || data.data || data;
  return {
    item,
    capabilities: normalizeProjectCapabilities(data.capabilities || item.capabilities, {
      canUpdate: true,
      canManageMilestones: true,
    }),
    mode: 'api',
  };
}

/**
 * Create a new project record.
 */
export async function createProject(payload) {
  const { projectsEndpoint } = getProjectsConfig();
  if (!projectsEndpoint) {
    throw createApiContractPendingError('Projects', PROJECTS_ENV_KEYS.projects);
  }

  const response = await http.post(projectsEndpoint, payload);
  const data = response?.data && typeof response.data === 'object' ? response.data : {};
  return {
    item: data.item || data.data || data,
    capabilities: normalizeProjectCapabilities(data.capabilities, {
      canUpdate: true,
      canManageMilestones: true,
    }),
    mode: 'api',
  };
}

/**
 * Update an existing project record.
 */
export async function updateProject(id, payload) {
  const { projectsEndpoint } = getProjectsConfig();
  if (!projectsEndpoint) {
    throw createApiContractPendingError('Projects', PROJECTS_ENV_KEYS.projects);
  }

  const response = await http.patch(`${projectsEndpoint}/${id}`, payload);
  const data = response?.data && typeof response.data === 'object' ? response.data : {};
  return {
    item: data.item || data.data || data,
    capabilities: normalizeProjectCapabilities(data.capabilities, {
      canUpdate: true,
      canManageMilestones: true,
    }),
    mode: 'api',
  };
}

// ---------------------------------------------------------------------------
// Milestones & Project Activity Feed
// ---------------------------------------------------------------------------

/**
 * List milestones for a project, preserving explicit visibility separation.
 */
export async function listProjectMilestones(projectId, params = {}) {
  const { projectsEndpoint } = getProjectsConfig();
  if (!projectsEndpoint) {
    throw createApiContractPendingError('Project Milestones', PROJECTS_ENV_KEYS.projects);
  }

  const response = await http.get(`${projectsEndpoint}/${projectId}/milestones`, { params });
  const normalized = normalizeListPayload(response?.data, params, 25);
  const items = normalized.items.map((item) => ({
    ...item,
    visibilityScope: normalizeVisibilityScope(item.visibilityScope),
  }));
  const { clientVisibleItems, internalOnlyItems } = partitionByVisibility(items);

  return {
    items,
    clientVisibleItems,
    internalOnlyItems,
    pagination: normalized.pagination,
    capabilities: normalizeProjectCapabilities(normalized.data.capabilities, {
      canManageMilestones: true,
    }),
    mode: 'api',
  };
}

/**
 * Create a milestone within a project.
 */
export async function createProjectMilestone(projectId, payload) {
  const { projectsEndpoint } = getProjectsConfig();
  if (!projectsEndpoint) {
    throw createApiContractPendingError('Project Milestones', PROJECTS_ENV_KEYS.projects);
  }

  const response = await http.post(`${projectsEndpoint}/${projectId}/milestones`, payload);
  const data = response?.data && typeof response.data === 'object' ? response.data : {};
  return {
    item: data.item || data.data || data,
    mode: 'api',
  };
}

/**
 * Update an existing project milestone.
 */
export async function updateProjectMilestone(projectId, milestoneId, payload) {
  const { projectsEndpoint } = getProjectsConfig();
  if (!projectsEndpoint) {
    throw createApiContractPendingError('Project Milestones', PROJECTS_ENV_KEYS.projects);
  }

  const response = await http.patch(
    `${projectsEndpoint}/${projectId}/milestones/${milestoneId}`,
    payload
  );
  const data = response?.data && typeof response.data === 'object' ? response.data : {};
  return {
    item: data.item || data.data || data,
    mode: 'api',
  };
}

/**
 * List chronological project activity feed items, separating client-visible updates
 * from internal-only engineering/staff activity.
 */
export async function listProjectActivity(projectId, params = {}) {
  const { projectsEndpoint } = getProjectsConfig();
  if (!projectsEndpoint) {
    throw createApiContractPendingError('Project Activity', PROJECTS_ENV_KEYS.projects);
  }

  const response = await http.get(`${projectsEndpoint}/${projectId}/activity`, { params });
  const normalized = normalizeListPayload(response?.data, params, 25);
  const items = normalized.items.map((item) => ({
    ...item,
    visibilityScope: normalizeVisibilityScope(item.visibilityScope),
  }));
  const { clientVisibleItems, internalOnlyItems } = partitionByVisibility(items);

  return {
    items,
    clientVisibleItems,
    internalOnlyItems,
    pagination: normalized.pagination,
    mode: 'api',
  };
}

// ---------------------------------------------------------------------------
// Documents & Deliverables (Project-scoped & Global /admin/documents Library)
// ---------------------------------------------------------------------------

/**
 * List deliverables and documents for a specific project, clearly partitioned into
 * `clientVisibleItems` and `internalOnlyItems`.
 */
export async function listProjectDocuments(projectId, params = {}) {
  const { documentsEndpoint } = getProjectsConfig();
  if (!documentsEndpoint) {
    throw createApiContractPendingError('Documents & Deliverables', PROJECTS_ENV_KEYS.documents);
  }

  const response = await http.get(documentsEndpoint, {
    params: { projectId, ...params },
  });
  const normalized = normalizeListPayload(response?.data, params, 25);
  const items = normalized.items.map((doc) => ({
    ...doc,
    visibilityScope: normalizeVisibilityScope(doc.visibilityScope),
    capabilities: normalizeDocumentCapabilities(doc.capabilities, {
      canPreview: true,
      canDownload: false,
      canToggleVisibility: false,
    }),
  }));
  const { clientVisibleItems, internalOnlyItems } = partitionByVisibility(items);

  return {
    items,
    clientVisibleItems,
    internalOnlyItems,
    pagination: normalized.pagination,
    capabilities: normalizeDocumentCapabilities(normalized.data.capabilities, {
      canUploadMetadata: true,
    }),
    mode: 'api',
  };
}

/**
 * List global role-authorized documents & deliverables for `/admin/documents`.
 */
export async function listDocuments(params = {}) {
  const { documentsEndpoint } = getProjectsConfig();
  if (!documentsEndpoint) {
    throw createApiContractPendingError('Documents Library', PROJECTS_ENV_KEYS.documents);
  }

  const response = await http.get(documentsEndpoint, { params });
  const normalized = normalizeListPayload(response?.data, params, DEFAULT_DOCUMENTS_PAGE_SIZE);
  const items = normalized.items.map((doc) => ({
    ...doc,
    visibilityScope: normalizeVisibilityScope(doc.visibilityScope),
    capabilities: normalizeDocumentCapabilities(doc.capabilities, {
      canPreview: true,
      canDownload: false,
    }),
  }));
  const { clientVisibleItems, internalOnlyItems } = partitionByVisibility(items);

  const projects = Array.isArray(normalized.data.filters?.projects)
    ? normalized.data.filters.projects
    : Array.from(
        new Map(
          items
            .filter((d) => d.projectId && d.projectName)
            .map((d) => [d.projectId, { id: d.projectId, name: d.projectName }])
        ).values()
      );

  return {
    items,
    clientVisibleItems,
    internalOnlyItems,
    pagination: normalized.pagination,
    filters: { projects },
    capabilities: normalizeDocumentCapabilities(normalized.data.capabilities, {
      canUploadMetadata: true,
    }),
    mode: 'api',
  };
}

/**
 * Register document or deliverable metadata (scoped to a project or global library).
 */
export async function registerDocumentMetadata(payload) {
  const { documentsEndpoint } = getProjectsConfig();
  if (!documentsEndpoint) {
    throw createApiContractPendingError('Documents Library', PROJECTS_ENV_KEYS.documents);
  }

  const response = await http.post(documentsEndpoint, payload);
  const data = response?.data && typeof response.data === 'object' ? response.data : {};
  const item = data.item || data.data || data;
  return {
    item: {
      ...item,
      visibilityScope: normalizeVisibilityScope(item.visibilityScope || payload.visibilityScope),
    },
    mode: 'api',
  };
}

/**
 * Upload an actual file multipart payload and persist deliverable metadata on backend.
 */
export async function uploadDocumentFile(formData) {
  const { documentsEndpoint } = getProjectsConfig();
  if (!documentsEndpoint) {
    throw createApiContractPendingError('Documents Library', PROJECTS_ENV_KEYS.documents);
  }

  const response = await http.post(`${documentsEndpoint}/upload`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  const data = response?.data && typeof response.data === 'object' ? response.data : {};
  const item = data.item || data.data || data;
  return {
    item: {
      ...item,
      visibilityScope: normalizeVisibilityScope(item.visibilityScope),
    },
    mode: 'api',
  };
}

/**
 * Resolve a backend-authorized document download action.
 * Never bypasses missing backend authorization capabilities.
 */
export async function requestDocumentDownload(doc) {
  const capabilities = normalizeDocumentCapabilities(doc?.capabilities);
  if (!capabilities.canDownload) {
    throw createUnsupportedCapabilityError('Document download');
  }

  const { documentsEndpoint } = getProjectsConfig();
  if (!documentsEndpoint) {
    throw createApiContractPendingError('Documents Library', PROJECTS_ENV_KEYS.documents);
  }

  if (doc?.downloadUrl) {
    return {
      url: doc.downloadUrl,
      fileName: doc.fileName || `${doc.id}.pdf`,
      mode: 'api',
    };
  }
  const response = await http.get(`${documentsEndpoint}/${doc.id}/download`);
  const data = response?.data && typeof response.data === 'object' ? response.data : {};
  return {
    url: data.downloadUrl || data.url || null,
    fileName: data.fileName || doc.fileName || `${doc.id}.pdf`,
    mode: 'api',
  };
}

export async function deleteProject(id) {
  const { projectsEndpoint } = getProjectsConfig();
  const safeId = String(id || '').trim();
  if (!projectsEndpoint) {
    throw createApiContractPendingError('Projects', PROJECTS_ENV_KEYS.projects);
  }

  const response = await http.delete(`${projectsEndpoint}/${encodeURIComponent(safeId)}`);
  return { message: response?.data?.message || 'Project deleted.' };
}

export async function deleteDocument(id) {
  const { documentsEndpoint } = getProjectsConfig();
  const safeId = String(id || '').trim();
  if (!documentsEndpoint) {
    throw createApiContractPendingError('Documents Library', PROJECTS_ENV_KEYS.documents);
  }

  const response = await http.delete(`${documentsEndpoint}/${encodeURIComponent(safeId)}`);
  return { message: response?.data?.message || 'Document deleted.' };
}

export async function toggleDocumentVisibility(id, visibilityScope) {
  const { documentsEndpoint } = getProjectsConfig();
  const safeId = String(id || '').trim();
  if (!documentsEndpoint) {
    throw createApiContractPendingError('Documents Library', PROJECTS_ENV_KEYS.documents);
  }

  const response = await http.patch(`${documentsEndpoint}/${encodeURIComponent(safeId)}/visibility`, {
    visibilityScope: normalizeVisibilityScope(visibilityScope),
  });
  const data = response?.data && typeof response.data === 'object' ? response.data : {};
  const item = data.item || data.data || data;
  return {
    item: {
      ...item,
      visibilityScope: normalizeVisibilityScope(item.visibilityScope || visibilityScope),
    },
    mode: 'api',
  };
}
