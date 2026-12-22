/**
 * Assign Users Service
 * Service functions for the Assign Users screen
 * Handles API calls for assigning LCs to Supervisors and Participants to LCs
 */

import type { UserSearchResponse } from '@app-types/Users';
import axios from 'axios';
import api, { getToken } from './api';
import { API_ENDPOINTS } from './apiEndpoints';
import { BRAC_UTILITY_ENDPOINTS } from './bracUtilityEndpoints';
import { getProvincesList, getAllSites } from './usersService';
import { formatWorkScope } from '../utils/workScope';
import { getGlobalProgramId } from '../utils/programId';

// Type declaration for process.env (injected by webpack DefinePlugin on web, available in React Native)
declare const process: {
  env: {
    [key: string]: string | undefined;
  };
} | undefined;

/**
 * Get supervisors list - Dynamic supervisor filter from API
 * Fetches supervisors (tenant_admin) - all supervisors if no province provided, or filtered by province
 * 
 * @param params - Optional parameters including province and pagination
 * @returns A promise resolving to the supervisors response from the API
 */
export const getSupervisorsByProvince = async (
  params?: { provinceId?: string; siteIds?: string[]; page?: number; limit?: number, search?:string }
): Promise<UserSearchResponse> => {
  try {
    const { provinceId, siteIds, page = 1, limit = 100, search = "" } = params || {};
    
    // Build query string
    const queryParams = new URLSearchParams({
      tenant_code: 'brac', // Hardcoded tenant code for browser compatibility
      type: 'tenant_admin',
      status: 'ACTIVE', // only active supervisors can be chosen
      sort_by: 'name',
      order: 'ASC',
      search,
      page: page.toString(),
      limit: limit.toString(),
    });

    const endpoint = `${API_ENDPOINTS.USERS_LIST}?${queryParams.toString()}`;
    
    // Build request body - province goes in meta.province (only if province is provided)
    const requestBody: any = {};
    const meta: any = {};
    if (provinceId && provinceId !== 'all-provinces' && provinceId !== 'all-Provinces') {
      // Supervisors are matched on the provinces they work in (array)
      meta.work_provinces = [provinceId];
    }
    if (siteIds && siteIds.length > 0) {
      meta.work_sites = siteIds;
    }
    if (Object.keys(meta).length > 0) {
      requestBody.meta = meta;
    }
    
    // POST request to fetch supervisors
    const response = await api.post<UserSearchResponse>(endpoint, requestBody);
    return response.data;
  } catch (error: any) {
    // Error is already handled by axios interceptor
    throw error;
  }
};

let workScopeLookupPromise: Promise<{ provinces: any[]; sites: any[] }> | null = null;
const getWorkScopeLookup = () => {
  if (!workScopeLookupPromise) {
    workScopeLookupPromise = Promise.all([getProvincesList(), getAllSites()])
      .then(([provinces, sites]) => ({ provinces, sites }))
      .catch(() => {
        workScopeLookupPromise = null; // retry next time
        return { provinces: [], sites: [] };
      });
  }
  return workScopeLookupPromise;
};

/**
 * Active supervisors as options for a PaginatedSelect. `secondaryText` carries the supervisor's
 * work provinces and sites ("Province 1: Site1, Site2   Province 2: Site 3, Site 4").
 */
export const getSupervisorOptions = async (params?: {
  provinceId?: string;
  siteIds?: string[];
  page?: number;
  limit?: number;
  search?: string;
}): Promise<{ data: any[]; total: number }> => {
  const [response, lookup] = await Promise.all([getSupervisorsByProvince(params), getWorkScopeLookup()]);
  const data = response.result?.data || [];
  return {
    data: data.map((s: any) => ({
      label: s.name || s.full_name || s.email || 'Unknown',
      value: String(s.id || s._id || s.email || ''),
      ...s,
      secondaryText: formatWorkScope(s, lookup.provinces, lookup.sites) || undefined,
    })),
    total: (response.result as any)?.total ?? (response.result as any)?.count ?? data.length,
  };
};

/**
 * List program users of the given role(s) that are not yet assigned, scoped by work province / site.
 * POST programUsers/unassigned?page=&limit=&search=
 * body: { programId, sortOrder, filters: { type, work_provinces, work_sites } }
 *
 * @param params.type - role titles to list (e.g. ['org_admin'] for coaches, ['user'] for participants)
 */
export const getUnassignedUsers = async (params: {
  type: string;
  page?: number;
  limit?: number;
  search?: string;
  provinceIds?: string[];
  siteIds?: string[];
  sortOrder?: 'asc' | 'desc';
}): Promise<UserSearchResponse> => {
  const { type, page = 1, limit = 20, search, provinceIds = [], siteIds = [], sortOrder = 'asc' } = params;

  const queryParams = new URLSearchParams({
    page: page.toString(),
    limit: limit.toString(),
  });
  if (search && search.trim()) {
    queryParams.append('search', search.trim());
  }

  const filters: Record<string, any> = { type : [type] };
  if (provinceIds.length > 0) {
    filters[type === 'org_admin' ? 'work_provinces' : 'province'] = provinceIds;
  }
  if (siteIds.length > 0) {
    filters[type === 'org_admin' ? 'work_sites' : 'site'] = siteIds;
  }

  const response = await api.post<UserSearchResponse>(
    `${API_ENDPOINTS.LIST_UNASSINED_BY_TYPE}?${queryParams.toString()}`,
    {
      programId: getGlobalProgramId(),
      sortOrder,
      filters,
    },
  );
  return response.data;
};

/** Coaches (org_admin) that can still be assigned to a supervisor. */
export const getLinkageChampions = (params: {
  page?: number;
  limit?: number;
  search?: string;
  provinceIds?: string[];
  siteIds?: string[];
}): Promise<UserSearchResponse> => getUnassignedUsers({ ...params, type: 'org_admin' });

/** Participants (user) that can still be assigned to a coach. */
export const getUnassignedParticipants = (params: {
  page?: number;
  limit?: number;
  search?: string;
  provinceIds?: string[];
  siteIds?: string[];
}): Promise<UserSearchResponse> => getUnassignedUsers({ ...params, type: 'user' });

/**
 * Get participants (user type) list for a program
 * Fetches participants that can be assigned to LCs
 * 
 * @param programId - Program ID (e.g., "6952469bd9f179bdf8abe717")
 * @param params - Optional parameters (excludeMapped, limit, province, site, page, userIds)
 * @returns A promise resolving to the participants response from the API
 */
export const getParticipants = async (
  programId: string,
  params?: {
    excludeMapped?: boolean;
    limit?: number;
    province?: string;
    site?: string;
    page?: number;
    search?: string;
    /** When set, sent in the request body to restrict results to these user IDs. */
    userIds?: (string | number)[];
    /**
     * Query `type` for program user search (defaults to `user`).
     * Pass a comma-separated list when enriching a mixed-role admin table.
     */
    searchType?: string;
  }
): Promise<UserSearchResponse> => {
  try {
    const {
      excludeMapped = true,
      limit = 100,
      province,
      site,
      page = 1,
      search,
      userIds,
      searchType = 'user',
    } = params || {};
    
    // Build query string
    const queryParams = new URLSearchParams({
      programId: programId,
      excludeMapped: excludeMapped.toString(),
      limit: limit.toString(),
      type: searchType,
      page: page.toString(),
    });

    // Add optional search parameter (name/email)
    if (search && search.trim()) {
      queryParams.append('search', search.trim());
    }

    const endpoint = `${API_ENDPOINTS.PROGRAM_USERS_SEARCH}?${queryParams.toString()}`;
    
    // Build request body - province and site go in meta (similar to UserManagement)
    const requestBody: any = {};
    const meta: any = {};
    
    if (province && province !== 'all-provinces' && province !== 'all-Provinces') {
      meta.province = province; // Province ID (e.g., "69806d35b0bb2500136cfba5")
    }
    
    if (site && site !== 'all-sites') {
      meta.site = site; // Site ID
    }
    
    // Add meta to requestBody if it has at least one property
    if (Object.keys(meta).length > 0) {
      requestBody.meta = meta;
    }

    if (userIds && userIds.length > 0) {
      requestBody.userIds = userIds.map((id) =>
        typeof id === 'string' && /^\d+$/.test(id) ? Number(id) : id
      );
    }
    
    // POST request to fetch participants
    const response = await api.post<UserSearchResponse>(endpoint, requestBody);
    return response.data;
  } catch (error: any) {
    // Error is already handled by axios interceptor
    throw error;
  }
};

/** programUsers/entities `level`: 0 = a supervisor's org_admins (coaches), 1 = the users under those coaches. */
const levelForType = (type?: string): number | undefined =>
  type === 'org_admin' ? 0 : type === 'user' ? 1 : undefined;

/**
 * Get mapped LCs for a supervisor
 * Fetches the list of Coaches assigned to a specific supervisor
 * 
 * @param params - Query parameters
 * @returns A promise resolving to the mapped LCs response from the API
 */
export const getMappedLCsForSupervisor = async (params: {
  userId: string; // Supervisor's user ID
  programId: string; // Program ID
  type?: string; // Entity type (default: "org_admin")
  page?: number; // Page number (default: 1)
  limit?: number; // Limit per page (default: 5)
  search?: string; // Search query (default: "")
}): Promise<any> => {
  try {
    const { userId, programId, type = 'org_admin', page = 1, limit = 5, search = '' } = params;
    
    // Build query string (userId in the query)
    const queryParams = new URLSearchParams({
      userId,
      type,
      page: page.toString(),
      limit: limit.toString(),
      search: search,
      programId: programId,
    });
    // A supervisor's coaches are level 0
    const level = levelForType(type);
    if (level !== undefined) queryParams.append('level', String(level));

    const endpoint = `${API_ENDPOINTS.PROGRAM_USER_ENTITIES}?${queryParams.toString()}`;
    
    // GET request to fetch mapped LCs
    const response = await api.get<any>(endpoint);
    return response.data;
  } catch (error: any) {
    // Error is already handled by axios interceptor
    throw error;
  }
};

/**
 * List entities (coaches / participants) under a logged-in supervisor via programUsers/entities/{userId}.
 * `type` is translated to `level` (org_admin = 0, user = 1); `province` and `site` are only sent when provided.
 */
export const listSupervisorEntities = async (params: {
  userId: string;
  programId: string;
  page?: number;
  limit?: number;
  search?: string;
  type?: string;
  province?: string;
  site?: string;
  sort_by?: string;
  order?: 'ASC' | 'DESC';
}): Promise<any> => {
  const { userId, programId, page = 1, limit = 10, search = '', type, province, site, sort_by, order } = params;
  const queryParams = new URLSearchParams({
    userId,
    page: page.toString(),
    limit: limit.toString(),
    search,
    programId,
  });
  // Role filter -> `type` (role title) and `level` (org_admin = 0, user = 1); no filter = everyone under the supervisor
  if (type) queryParams.append('type', type);
  const level = levelForType(type);
  if (level !== undefined) queryParams.append('level', String(level));
  if (province) queryParams.append('province', province);
  if (site) queryParams.append('site', site);
  if (sort_by) queryParams.append('sort_by', sort_by);
  if (order) queryParams.append('order', order);
  const response = await api.get<any>(`${API_ENDPOINTS.PROGRAM_USER_ENTITIES}?${queryParams.toString()}`);
  //console.log('listSupervisorEntities response:', response);
  return response.data;
};

/**
 * Assign LCs to Supervisor
 * Creates or updates program user assignments
 * 
 * @param params - Assignment parameters
 * @returns A promise resolving to the API response
 */
export const assignLCsToSupervisor = async (params: {
  userId: string; // Supervisor's user ID
  programId: string; // Program ID
  assignedUserIds: string[]; // Array of LC user IDs
  assignedUsersStatus?: string; // Status for assigned users (default: "ACTIVE")
  userRolesToEntityTypeMap?: Record<string, string>; // Role to entity type mapping
}): Promise<any> => {
  try {
    const {
      userId,
      programId,
      assignedUserIds,
      assignedUsersStatus = 'ACTIVE',
      userRolesToEntityTypeMap = {
        org_admin: 'linkageChampion',
        tenant_admin: 'supervisor',
        user: 'participant',
      },
    } = params;

    const endpoint = API_ENDPOINTS.UPDATE_ENTITY_DETAILS;
    
    const requestBody = {
      userId,
      programId,
      assignedUserIds,
      assignedUsersStatus,
      userRolesToEntityTypeMap,
    };
    
    // // Additional headers (static for now)
    // const headers = {
    //   // @ts-ignore - process.env is injected by webpack DefinePlugin on web, available in React Native
    //   'admin-access-token': process.env.ADMIN_ACCESS_TOKEN,
    //   // @ts-ignore - process.env is injected by webpack DefinePlugin on web, available in React Native
    //   'tenantId': process.env.TENANT_CODE_NAME,
    //   // @ts-ignore - process.env is injected by webpack DefinePlugin on web, available in React Native
    //   'orgId': process.env.ORG_ID,
    // }
    const response = await api.post<any>(endpoint, requestBody);
    // Check if HTTP response status is 200 (success)
    if (response.status !== 200) {
      throw new Error(`API request failed with status ${response.status}`);
    }
    
    // Check response data status - if it contains an error status, throw error
    const responseData = response.data;
    if (responseData?.status) {
      // Check for error status codes in response body
      if (responseData.status !== 200 && 
          responseData.status !== 'OK' && 
          responseData.status !== 'SUCCESS' &&
          responseData.status.toString().startsWith('ERR_')) {
        throw new Error(responseData?.message || 'API request failed');
      }
    }
    
    return response.data;
  } catch (error: any) {
    // Error is already handled by axios interceptor
    throw error;
  }
};

/**
 * Assign Participants to LC
 * Creates or updates program user assignments for participants to Coaches
 * 
 * @param params - Assignment parameters
 * @returns A promise resolving to the API response
 */
export const assignParticipantsToLC = async (params: {
  userId: string; // LC's user ID
  programId: string; // Program ID
  assignedUserIds: string[]; // Array of participant user IDs
  assignedUsersStatus?: string; // Status for assigned users (default: "NOT_ONBOARDED")
  userRolesToEntityTypeMap?: Record<string, string>; // Role to entity type mapping
}): Promise<any> => {
  try {
    const {
      userId,
      programId,
      assignedUserIds,
      assignedUsersStatus = 'NOT_ONBOARDED',
      userRolesToEntityTypeMap = {
        org_admin: 'linkageChampion',
        tenant_admin: 'supervisor',
        user: 'participant',
      },
    } = params;

    const endpoint = API_ENDPOINTS.UPDATE_ENTITY_DETAILS;
    
    const requestBody = {
      userId,
      programId,
      assignedUserIds,
      assignedUsersStatus,
      userRolesToEntityTypeMap,
    };
    
    // Additional headers (static values as fallback if env vars are not set)
    // @ts-ignore - process.env is injected by webpack DefinePlugin on web, available in React Native
    const adminAccessToken = process.env.ADMIN_ACCESS_TOKEN;
    // @ts-ignore - process.env is injected by webpack DefinePlugin on web, available in React Native
    const tenantId = process.env.TENANT_CODE_NAME;
    // @ts-ignore - process.env is injected by webpack DefinePlugin on web, available in React Native
    const orgId = process.env.ORG_ID;

    const response = await api.post<any>(endpoint, requestBody);
    
    // Check if HTTP response status is 200 (success)
    if (response.status !== 200) {
      throw new Error(`API request failed with status ${response.status}`);
    }
    
    // Check response data status - if it contains an error status, throw error
    const responseData = response.data;
    if (responseData?.status) {
      // Check for error status codes in response body
      if (responseData.status !== 200 && 
          responseData.status !== 'OK' && 
          responseData.status !== 'SUCCESS' &&
          responseData.status.toString().startsWith('ERR_')) {
        throw new Error(responseData?.message || 'Failed to assign participants to LC.');
      }
    }
    
    // Also check for responseCode if status is not present
    if (responseData?.responseCode && responseData.responseCode !== 'OK') {
      throw new Error(responseData?.message || 'Failed to assign participants to LC.');
    }
    
    return response.data;
  } catch (error: any) {
    // Error is already handled by axios interceptor
    throw error;
  }
};

/**
 * Get mapped participants for an LC
 * Fetches the list of participants assigned to a specific Coach
 * 
 * @param params - Query parameters
 * @returns A promise resolving to the mapped participants response from the API
 */
export const getMappedParticipantsForLC = async (params: {
  userId: string; // LC's user ID
  programId: string; // Program ID
  type?: string; // Entity type (default: "user")
  page?: number; // Page number (default: 1)
  limit?: number; // Limit per page (default: 100)
  search?: string; // Search query (default: "")
  status?: string; // Comma-separated entity statuses to include (default: all)
}): Promise<any> => {
  try {
    const { userId, programId, type = 'user', page = 1, limit = 100, search = '', status } = params;
    
    // Build query string (userId in the query). A coach (org_admin) gets their users, so no level.
    const queryParams = new URLSearchParams({
      userId,
      type,
      page: page.toString(),
      limit: limit.toString(),
      search: search,
      programId: programId,
    });
    if (status) queryParams.append('status', status);

    const endpoint = `${API_ENDPOINTS.PROGRAM_USER_ENTITIES}?${queryParams.toString()}`;
    
    // GET request to fetch mapped participants
    const response = await api.get<any>(endpoint);
    return response.data;
  } catch (error: any) {
    // Error is already handled by axios interceptor
    throw error;
  }
};

export interface ReassignParticipantsResult {
  batchId: string;
  status: 'processing' | 'completed';
  total: number;
  succeeded: number;
  failed: number;
  pending: number;
  users: { userId: string; status: 'INITIATED' | 'SUCCESS' | 'FAILED'; error?: string | null }[];
}

/** One API call: move `users` from the coach `originalId` to the coach `targetId`. */
const startReassignment = async (body: {
  originalId: string;
  targetId: string;
  reason?: string;
  users: string[];
}): Promise<ReassignParticipantsResult> => {
  const url = BRAC_UTILITY_ENDPOINTS.REASSIGN_PARTICIPANTS();
  const token = await getToken();
  // brac-utility-service is called directly (not through the interface service / gateway)
  try {
    const response = await axios.post<any>(url, body, {
      timeout: 60000,
      headers: { 'Content-Type': 'application/json', ...(token ? { 'x-auth-token': token } : {}) },
    });
    return response.data?.result;
  } catch (err: any) {
    throw new Error(err?.response?.data?.message || err?.message || 'REASSIGNMENT_FAILED');
  }
};

/**
 * Start moving participants from their current LC (coach) to another one. The API takes one original coach per
 * request, so the selection is grouped by coach and sent group by group. The API answers as soon as a batch is
 * queued; the moves themselves happen in the background.
 * Resolves with the ids that were queued and the ones whose request was rejected.
 */
export const reassignParticipants = async (payload: {
  targetLcId: string;
  reason?: string;
  participants: { participantId: string; sourceLcId: string }[];
}): Promise<{ started: string[]; failed: { participantId: string; error: string }[] }> => {
  const bySource = new Map<string, string[]>();
  payload.participants.forEach((p) => bySource.set(p.sourceLcId, [...(bySource.get(p.sourceLcId) || []), p.participantId]));

  const started: string[] = [];
  const failed: { participantId: string; error: string }[] = [];
  for (const [originalId, users] of bySource) {
    try {
      await startReassignment({ originalId, targetId: payload.targetLcId, reason: payload.reason, users });
      started.push(...users);
    } catch (e: any) {
      // one coach's request failing must not hide what was started for the others
      failed.push(...users.map((participantId) => ({ participantId, error: e.message })));
    }
  }
  return { started, failed };
};
