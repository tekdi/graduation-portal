import { useEffect, useState } from 'react';
import { fetchReportFilterOptions } from '../../../services/bracReporting/bracReportingService';
import { getProvincesList, getSitesByProvince } from '../../../services/usersService';
import { EMPTY_FILTERS } from '../../ParticipantsReport/types';

export interface ScopeOption {
  label: string;
  value: string;
}

const SITE_PAGE_SIZE = 100;

const toOption = (entity: any): ScopeOption => ({
  label: entity.name || entity.metaInformation?.name || entity._id,
  value: entity._id,
});

const loadSites = async (provinceId: string) => {
  const sites: any[] = [];
  for (let page = 1; ; page++) {
    const response = await getSitesByProvince({ provinceId, page, limit: SITE_PAGE_SIZE });
    const batch = response.result?.data || [];
    sites.push(...batch);
    if (batch.length < SITE_PAGE_SIZE) return sites;
  }
};

/**
 * Province, site and coach options for the Coach page. The reporting service decides which coaches
 * the caller may see (and locks the province for a supervisor mapped to one); provinces and sites
 * come from the entity service, the same lists the Participants Report filters use.
 */
export const useScopeOptions = (provinceId: string, siteId: string, enabled: boolean) => {
  const [provinces, setProvinces] = useState<ScopeOption[]>([]);
  const [sites, setSites] = useState<ScopeOption[]>([]);
  const [coaches, setCoaches] = useState<ScopeOption[]>([]);
  const [lockedProvince, setLockedProvince] = useState<ScopeOption | null>(null);

  useEffect(() => {
    if (!enabled) return;
    getProvincesList()
      .then(list => setProvinces(list.map(toOption)))
      .catch(() => setProvinces([]));
  }, [enabled]);

  const effectiveProvince = lockedProvince?.value || provinceId;

  useEffect(() => {
    setSites([]);
    if (!enabled || !effectiveProvince) return;
    let cancelled = false;
    loadSites(effectiveProvince)
      .then(list => !cancelled && setSites(list.map(toOption)))
      .catch(() => !cancelled && setSites([]));
    return () => {
      cancelled = true;
    };
  }, [enabled, effectiveProvince]);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    fetchReportFilterOptions({ ...EMPTY_FILTERS, provinceId, siteId })
      .then(options => {
        if (cancelled) return;
        setCoaches(options.coaches.map(coach => ({ label: coach.name, value: coach.id })));
        setLockedProvince(
          options.provinceLocked && options.province
            ? { label: options.province.name, value: options.province.id }
            : null,
        );
      })
      .catch(() => !cancelled && setCoaches([]));
    return () => {
      cancelled = true;
    };
  }, [enabled, provinceId, siteId]);

  return { provinces, sites, coaches, lockedProvince };
};
