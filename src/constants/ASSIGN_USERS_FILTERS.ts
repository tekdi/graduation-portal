/**
 * Assign Users Filter Configurations
 * Data-driven filter definitions for the Assign Users screen
 * All filter logic for assigning LCs to Supervisors and Participants to LCs
 */

import { useState, useEffect, useMemo, useCallback } from 'react';
import { getProvincesList, getSitesByProvince } from '../services/usersService';
import { getSupervisorOptions } from '../services/assignUsersService';
import type { FilterConfig, PaginatedSelectFetchParams, PaginatedSelectFetchResult } from './USER_MANAGEMENT';
import type { ProvinceEntity, AdminUserManagementData, SiteEntity } from '@app-types/Users';

// Search filter for LC assignment
export const SearchFilter: FilterConfig = {
  nameKey: 'common.search',
  attr: 'search',
  type: 'search',
  data: [],
  placeholderKey: 'admin.filters.searchPlaceholder',
};

// Search filter for participant assignment
export const ParticipantSearchFilter: FilterConfig = {
  nameKey: 'common.search',
  attr: 'search',
  type: 'search',
  data: [],
  placeholderKey: 'admin.filters.searchPlaceholder',
};

/**
 * Hook to get supervisor filter options.
 * Returns a province (regular select) + supervisor (paginated-select that queries the API
 * on demand, filtered by the currently selected province).
 *
 * The supervisor list is no longer pre-fetched; PaginatedSelect handles lazy loading.
 */
export const useSupervisorFilterOptions = (
  filters: Record<string, any> = {},
  enabled = true
): {
  filters: ReadonlyArray<FilterConfig>;
} => {
  const [provinces, setProvinces] = useState<ProvinceEntity[]>([]);

  useEffect(() => {
    if (!enabled) {
      setProvinces([]);
      return;
    }
    const fetchProvinces = async () => {
      const provincesData = await getProvincesList();
      setProvinces(provincesData);
    };
    fetchProvinces();
  }, [enabled]);

  // Fetch function for the supervisor PaginatedSelect — closes over current province
  const supervisorFetchFn = useCallback(
    async ({ page, limit, search }: PaginatedSelectFetchParams): Promise<PaginatedSelectFetchResult> => {
      const selectedProvince = filters.filterByProvince;
      return getSupervisorOptions({
        provinceId:
          selectedProvince &&
          selectedProvince !== 'all-provinces' &&
          selectedProvince !== 'all-Provinces'
            ? selectedProvince
            : undefined,
        page,
        limit,
        search,
      });
    },
    // Regenerate when province changes so the new fetch closes over the new province value
    [filters.filterByProvince],
  );

  return useMemo(() => {
    const provinceFilterOptions = [
      { labelKey: 'admin.filters.allProvinces', value: 'all-provinces' },
      ...provinces.map((province: ProvinceEntity) => ({
        label: province.name,
        value: province._id,
      })),
    ];

    return {
      filters: [
        {
          nameKey: 'admin.filters.filterByProvince',
          attr: 'filterByProvince',
          type: 'select' as const,
          data: provinceFilterOptions,
        },
        {
          nameKey: 'admin.filters.selectSupervisor',
          attr: 'selectSupervisor',
          type: 'paginated-select' as const,
          placeholderKey: 'admin.filters.chooseSupervisor',
          fetchFn: supervisorFetchFn,
          // Clear supervisor list when province changes
          dependencyAttr: 'filterByProvince',
          dependencyKey: filters.filterByProvince ?? null,
          pageSize: 20,
          showSearch: true,
        },
      ],
    };
  }, [provinces, supervisorFetchFn, filters.filterByProvince]);
};

/**
 * Hook to get site filter options
 * Fetches all sites initially, filtered by province when selected
 * 
 * @param selectedProvinceId - Province ID selected in Step 1 (from supervisorFilterValues.filterByProvince)
 * @returns Object containing site filter configuration
 */
export const useSiteFilterOptions = (
  selectedProvinceId?: string,
  enabled = true
): {
  filters: ReadonlyArray<FilterConfig>;
  sites: SiteEntity[];
} => {
  // State for API data
  const [sites, setSites] = useState<SiteEntity[]>([]);

  // Fetch sites - all sites initially, filtered by province when selected
  useEffect(() => {
    if (!enabled) {
      setSites([]);
      return;
    }

    const fetchSites = async () => {
      try {
        // Fetch all sites if no province selected, or filtered by province if selected
        const sitesResponse = await getSitesByProvince({
          provinceId: selectedProvinceId && selectedProvinceId !== 'all-provinces' && selectedProvinceId !== 'all-Provinces' 
            ? selectedProvinceId 
            : undefined,
          page: 1,
          limit: 100,
        });
        const sitesData = sitesResponse.result?.data || [];
        setSites(sitesData);
      } catch (error) {
        console.error('Error fetching sites:', error);
        setSites([]);
      }
    };

    fetchSites();
  }, [enabled, selectedProvinceId]); // Re-fetch when province changes

  // Build dynamic filter options with API data
  return useMemo(() => {
    // Build site filter from API sites
    const siteFilterOptions = [
      { labelKey: 'admin.filters.allSites', value: 'all-sites' },
      ...sites.map((site: SiteEntity) => ({
        label: site.name,
        value: site._id, // Use _id as value for filtering
      })),
    ];

    return {
      filters: [
        {
          nameKey: 'admin.filters.site',
          attr: 'site',
          type: 'select' as const,
          placeholderKey: '',
          data: siteFilterOptions,
        },
      ],
      sites, // Return sites data for accessing details
    };
  }, [sites, selectedProvinceId]);
};

/**
 * Hook to get participant filter options (Province and Site)
 * Similar to useSiteFilterOptions but for participants
 *
 * @param selectedProvinceId - Province ID selected in filter
 * @param enabled - Whether the underlying province/site data should be fetched
 * @param lockProvince - When true, disables the province select (e.g. tenant_admin locked to own province)
 * @returns Object containing filter configuration
 */
export const useParticipantFilterOptions = (
  selectedProvinceId?: string,
  enabled = true,
  lockProvince = false,
  allowedProvinceIds: string[] = []
): {
  filters: ReadonlyArray<FilterConfig>;
  sites: SiteEntity[];
} => {
  // State for API data
  const [provinces, setProvinces] = useState<ProvinceEntity[]>([]);
  const [sites, setSites] = useState<SiteEntity[]>([]);

  // Fetch provinces from API on component mount
  useEffect(() => {
    if (!enabled) {
      setProvinces([]);
      return;
    }

    const fetchProvinces = async () => {
      const provincesData = await getProvincesList();
      setProvinces(provincesData);
    };
    fetchProvinces();
  }, [enabled]);

  // Fetch sites - all sites initially, filtered by province when selected
  useEffect(() => {
    if (!enabled) {
      setSites([]);
      return;
    }

    const fetchSites = async () => {
      try {
        // Fetch all sites if no province selected, or filtered by province if selected
        const sitesResponse = await getSitesByProvince({
          provinceId: selectedProvinceId && selectedProvinceId !== 'all-provinces' && selectedProvinceId !== 'all-Provinces' 
            ? selectedProvinceId 
            : undefined,
          page: 1,
          limit: 100,
        });
        const sitesData = sitesResponse.result?.data || [];
        setSites(sitesData);
      } catch (error) {
        console.error('Error fetching sites:', error);
        setSites([]);
      }
    };

    fetchSites();
  }, [enabled, selectedProvinceId]); // Re-fetch when province changes

  // Build dynamic filter options with API data
  return useMemo(() => {
    // Build province filter from API provinces
    const scopedProvinces = allowedProvinceIds.length > 0
      ? provinces.filter((p: ProvinceEntity) => allowedProvinceIds.includes(String(p._id)))
      : provinces;
    const provinceFilterOptions = [
      ...(allowedProvinceIds.length > 0 ? [] : [{ labelKey: 'admin.filters.allProvinces', value: 'all-provinces' }]),
      ...scopedProvinces.map((province: ProvinceEntity) => ({
        label: province.name,
        value: province._id,
      })),
    ];

    // Build site filter from API sites
    const siteFilterOptions = [
      { labelKey: 'admin.filters.allSites', value: 'all-sites' },
      ...sites.map((site: SiteEntity) => ({
        label: site.name,
        value: site._id,
      })),
    ];

    return {
      filters: [
        {
          nameKey: 'admin.filters.filterByProvince',
          attr: 'filterByProvince',
          type: 'select' as const,
          data: provinceFilterOptions,
          disabled: lockProvince,
        },
        {
          nameKey: 'admin.filters.site',
          attr: 'site',
          type: 'select' as const,
          placeholderKey: '',
          data: siteFilterOptions,
        },
      ],
      sites,
    };
  }, [provinces, sites, selectedProvinceId, lockProvince, allowedProvinceIds.join(',')]);
};

// NOTE: Participant filters are now provided by `useParticipantFilterOptions`.

/**
 * Province + Site filters scoped to a user's work scope (a supervisor's, or a coach's).
 *
 * - Province options: "All Provinces" + the scope's provinces (all provinces when the scope has none).
 *   "All Provinces" = every province in the scope (no province filter when the scope is unrestricted).
 * - Site options: "All Sites" + the sites of the selected province (or, under "All Provinces", the
 *   scope's sites), narrowed to the scope's sites when any fall in that province.
 *   "All Sites" = every in-scope site of the selection (no site filter when the scope is unrestricted).
 * - The first option ("All ...") is the default. The Select shows its first option when no value is
 *   set, so the effective values are derived here rather than stored in state; changing the province
 *   resets the site (`resetOnChange`).
 *
 * `ready` is false while the lists are loading, so callers can hold their fetch until the effective
 * province/site are known (avoids a request with a stale site).
 */
export const ALL_PROVINCES = 'all-provinces';
export const ALL_SITES = 'all-sites';

export const useScopedProvinceSiteFilters = (
  values: Record<string, any>,
  scopeProvinceIds: string[],
  scopeSiteIds: string[],
  enabled = true,
): {
  filters: ReadonlyArray<FilterConfig>;
  /** Province ids to send as work_provinces ([] = no province restriction). */
  provinceIds: string[];
  /** Site ids to send as work_sites ([] = no site restriction). */
  siteIds: string[];
  ready: boolean;
} => {
  const [provinces, setProvinces] = useState<ProvinceEntity[]>([]);
  const [provincesLoaded, setProvincesLoaded] = useState(false);
  const [sites, setSites] = useState<SiteEntity[]>([]);
  const [sitesLoadedFor, setSitesLoadedFor] = useState('');

  const scopeProvinceKey = scopeProvinceIds.join(',');
  const scopeSiteKey = scopeSiteIds.join(',');

  useEffect(() => {
    if (!enabled) {
      setProvinces([]);
      setProvincesLoaded(false);
      return;
    }
    let cancelled = false;
    setProvincesLoaded(false);
    getProvincesList()
      .then((all) => {
        if (cancelled) return;
        const scoped = scopeProvinceIds.length > 0
          ? all.filter((p: ProvinceEntity) => scopeProvinceIds.includes(String(p._id)))
          : all;
        setProvinces(scoped);
        setProvincesLoaded(true);
      })
      .catch(() => {
        if (cancelled) return;
        setProvinces([]);
        setProvincesLoaded(true);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, scopeProvinceKey]);

  const selectedProvince = provinces.find((p) => String(p._id) === String(values.province));
  const provinceKey = selectedProvince ? String(selectedProvince._id) : ALL_PROVINCES;

  useEffect(() => {
    if (!enabled || !provincesLoaded) {
      setSites([]);
      setSitesLoadedFor('');
      return;
    }
    let cancelled = false;
    setSites([]);
    setSitesLoadedFor('');
    getSitesByProvince({
      provinceId: provinceKey === ALL_PROVINCES ? undefined : provinceKey,
      page: 1,
      limit: 100,
    })
      .then((res) => {
        if (cancelled) return;
        const all: SiteEntity[] = res.result?.data || [];
        const inScope = scopeSiteIds.length > 0
          ? all.filter((s) => scopeSiteIds.includes(String(s._id)))
          : all;
        // Under "All Provinces" with no site scope the full site list is noise: only offer "All Sites"
        const shown =
          provinceKey === ALL_PROVINCES && scopeSiteIds.length === 0
            ? []
            : inScope.length > 0 ? inScope : all;
        setSites(shown);
        setSitesLoadedFor(provinceKey);
      })
      .catch((error) => {
        console.error('Error fetching sites:', error);
        if (cancelled) return;
        setSites([]);
        setSitesLoadedFor(provinceKey);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, provincesLoaded, provinceKey, scopeSiteKey]);

  const selectedSite = sites.find((s) => String(s._id) === String(values.site));

  const ready = enabled && provincesLoaded && sitesLoadedFor === provinceKey;

  // All Provinces -> every scope province (none = unrestricted); otherwise just the selected one
  const provinceIds = provinceKey === ALL_PROVINCES ? scopeProvinceIds : [provinceKey];
  // Specific site -> it; All Sites -> the in-scope sites that were listed (none listed = unrestricted)
  const siteIds = selectedSite
    ? [String(selectedSite._id)]
    : scopeSiteIds.length > 0
      ? sites.map((s) => String(s._id))
      : [];

  const filters = useMemo(
    () => [
      {
        nameKey: 'admin.filters.filterByProvince',
        attr: 'province',
        type: 'select' as const,
        data: [
          { labelKey: 'admin.filters.allProvinces', value: ALL_PROVINCES },
          ...provinces.map((p: ProvinceEntity) => ({ label: p.name, value: p._id })),
        ],
        resetOnChange: ['site'],
      },
      {
        nameKey: 'admin.filters.site',
        attr: 'site',
        type: 'select' as const,
        placeholderKey: '',
        data: [
          { labelKey: 'admin.filters.allSites', value: ALL_SITES },
          ...sites.map((s: SiteEntity) => ({ label: s.name, value: s._id })),
        ],
      },
    ],
    [provinces, sites],
  );

  return { filters, provinceIds, siteIds, ready };
};
