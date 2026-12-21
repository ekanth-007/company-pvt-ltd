import { http } from '@/services/api/http';

export const API_CONTRACT_PENDING_CODE = 'API_CONTRACT_PENDING';
export const DEFAULT_TEAM_PAGE_SIZE = 6;

const TEAM_ENV_KEY = 'VITE_TEAM_ENDPOINT';

function readEnvValue(key) {
  const value = import.meta.env?.[key];
  return typeof value === 'string' ? value.trim().replace(/\/+$/, '') : '';
}

/**
 * Inspect configured Team Directory endpoint.
 */
export function getTeamConfig() {
  const endpoint = readEnvValue(TEAM_ENV_KEY);

  return {
    endpoint,
    hasContract: Boolean(endpoint),
    isConfigured: Boolean(endpoint),
  };
}

function createApiContractPendingError() {
  const error = new Error(
    `API_CONTRACT_PENDING: Team Directory endpoint is not configured (${TEAM_ENV_KEY}). Configure ${TEAM_ENV_KEY} when the endpoint is ready.`
  );
  error.status = null;
  error.code = API_CONTRACT_PENDING_CODE;
  error.envVar = TEAM_ENV_KEY;
  error.fieldErrors = null;
  error.isNetworkError = false;
  error.isUnauthorized = false;
  error.isForbidden = false;
  error.isSessionExpired = false;
  error.isConfigurationError = true;
  return error;
}

function createNotFoundError(id) {
  const error = new Error(`Team member "${id}" was not found.`);
  error.status = 404;
  error.code = 'NOT_FOUND';
  error.fieldErrors = null;
  error.isNetworkError = false;
  error.isUnauthorized = false;
  error.isForbidden = false;
  error.isSessionExpired = false;
  error.isConfigurationError = false;
  return error;
}

function normalizeTeamMember(raw, index = 0) {
  if (!raw || typeof raw !== 'object') return null;
  const status = String(raw.availabilityStatus || raw.status || 'AVAILABLE')
    .trim()
    .toUpperCase();

  return {
    id: String(raw.id ?? `emp-${index + 1}`),
    userId: raw.userId != null ? String(raw.userId) : '',
    employeeCode: String(raw.employeeCode || raw.code || ''),
    name: String(raw.name || raw.fullName || 'Team Member'),
    roleTitle: String(raw.roleTitle || raw.designation || raw.role || 'Staff Member'),
    department: String(raw.department || 'General'),
    email: String(raw.email || ''),
    phone: String(raw.phone || raw.workPhone || ''),
    location: String(raw.location || ''),
    availabilityStatus: status,
    reportingTo: String(raw.reportingTo || raw.managerName || ''),
    skills: Array.isArray(raw.skills) ? raw.skills.map(String).filter(Boolean) : [],
    assignedProjects: Array.isArray(raw.assignedProjects)
      ? raw.assignedProjects.map((project) => ({
          id: String(project.id || ''),
          code: String(project.code || ''),
          name: String(project.name || 'Assigned Project'),
        }))
      : [],
    bio: String(raw.bio || ''),
  };
}

function normalizeListPayload(rawPayload, params = {}, defaultPageSize = DEFAULT_TEAM_PAGE_SIZE) {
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

  const items = rawItems.map(normalizeTeamMember).filter(Boolean);
  const pageSize = Math.max(
    1,
    Number(
      data.pagination?.pageSize ?? data.pageSize ?? data.size ?? params.pageSize ?? defaultPageSize
    )
  );
  const totalItems = Number(
    data.pagination?.totalItems ??
      data.totalItems ??
      data.totalElements ??
      data.total ??
      items.length
  );
  const totalPages = Math.max(
    1,
    Number(data.pagination?.totalPages ?? data.totalPages ?? Math.ceil(totalItems / pageSize))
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
    items,
    pagination: {
      page,
      pageSize,
      totalItems,
      totalPages,
    },
  };
}

function requireTeamEndpoint() {
  const { endpoint } = getTeamConfig();
  if (!endpoint) {
    throw createApiContractPendingError();
  }
  return endpoint;
}

/**
 * List API-authorized team directory members with search, department, status, and pagination.
 */
export async function listTeamMembers(params = {}) {
  const endpoint = requireTeamEndpoint();

  const search = String(params.search || '')
    .trim()
    .toLowerCase();
  const department = String(params.department || 'ALL').trim();
  const status = String(params.status || 'ALL')
    .trim()
    .toUpperCase();
  const safePage = Math.max(1, Number(params.page) || 1);
  const safePageSize = Math.max(1, Number(params.pageSize) || DEFAULT_TEAM_PAGE_SIZE);

  const response = await http.get(endpoint, {
    params: {
      search: search || undefined,
      department: department !== 'ALL' ? department : undefined,
      status: status !== 'ALL' ? status : undefined,
      page: safePage,
      pageSize: safePageSize,
    },
  });
  const normalized = normalizeListPayload(response?.data, params, safePageSize);
  const rawDepartments = Array.isArray(normalized.data.filters?.departments)
    ? normalized.data.filters.departments
    : normalized.items.map((item) => item.department);
  const departments = Array.from(
    new Set(rawDepartments.map((dept) => String(dept || '').trim()).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b));

  return {
    items: normalized.items,
    pagination: normalized.pagination,
    filters: { departments },
    capabilities: normalized.data.capabilities || {},
  };
}

/**
 * Fetch a single authorized team member profile detail by ID.
 */
export async function getTeamMember(id) {
  const safeId = String(id || '').trim();
  if (!safeId) {
    throw createNotFoundError(safeId);
  }
  const endpoint = requireTeamEndpoint();

  const response = await http.get(`${endpoint}/${encodeURIComponent(safeId)}`);
  const data = response?.data && typeof response.data === 'object' ? response.data : {};
  const candidate = data.item || data.data || data;
  const item = normalizeTeamMember(candidate);
  if (!item) {
    throw createNotFoundError(safeId);
  }
  return {
    item,
    capabilities: data.capabilities || {},
  };
}

/**
 * List active internal staff users eligible for Team Directory profiles.
 */
export async function listAssignableTeamUsers() {
  const endpoint = requireTeamEndpoint();
  const response = await http.get(`${endpoint}/assignees`);
  const list = Array.isArray(response?.data) ? response.data : [];
  return list
    .filter((u) => u && u.id != null)
    .map((u) => ({
      id: String(u.id),
      name: String(u.name || u.fullName || u.email || `User #${u.id}`),
      email: String(u.email || ''),
      role: String(u.role || ''),
      department: String(u.department || ''),
      jobTitle: String(u.jobTitle || ''),
    }));
}

/**
 * Create or update a team directory profile for an existing internal user.
 */
export async function upsertTeamMember(payload) {
  const endpoint = requireTeamEndpoint();
  const response = await http.post(endpoint, payload);
  const data = response?.data && typeof response.data === 'object' ? response.data : {};
  const candidate = data.item || data.data || data;
  return {
    item: normalizeTeamMember(candidate),
    capabilities: data.capabilities || {},
  };
}
