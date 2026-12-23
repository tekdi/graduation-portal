import TitleHeader from '@components/TitleHeader';
import { titleHeaderStyles } from '@components/TitleHeader/Styles';
import { VStack, HStack, Button, Text, Card, Box, LucideIcon } from '@ui';
import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { getWorkProvinceIds, getWorkSiteIds, getWorkLabels } from '../../utils/workScope';
import MissingProgramIdBanner from '@components/MissingProgramIdBanner';
import { getGlobalProgramId } from '@utils/programId';
import { useLanguage } from '@contexts/LanguageContext';
import type { ViewProps, TextProps } from 'react-native';
import DataTable from '@components/DataTable';
import type { ColumnDef } from '@app-types/components';
import {
  SearchFilter,
  ParticipantSearchFilter,
  useSupervisorFilterOptions,
  useScopedProvinceSiteFilters,
} from '@constants/ASSIGN_USERS_FILTERS';
import type { PaginatedSelectFetchParams, PaginatedSelectFetchResult } from '@constants/USER_MANAGEMENT';
import UserAvatarCard from '@components/UserAvatarCard';
import { AssignUsersStyles } from './Styles';
import { theme } from '@config/theme';
import { getLinkageChampions, assignLCsToSupervisor, getMappedLCsForSupervisor, getUnassignedParticipants, assignParticipantsToLC, getMappedParticipantsForLC, getSupervisorOptions } from '../../services/assignUsersService';
import { getInitials } from '@utils/helper';
import { useIsTenantAdmin, useAuth } from '../../contexts/AuthContext';
import ParticipantReassign from './ParticipantReassign';

// Type declaration for process.env (injected by webpack DefinePlugin on web, available in React Native)
declare const process:
  | {
      env: {
        [key: string]: string | undefined;
      };
    }
  | undefined;

const AssignUsersScreen = () => {
 const { t } = useLanguage();
 const { user } = useAuth();
 const isSupervisor = useIsTenantAdmin();
 type AssignTab = 'LC_TO_SUPERVISOR' | 'PARTICIPANT_TO_LC' | 'PARTICIPANT_REASSIGN';

 // Supervisors default to PARTICIPANT_TO_LC, others default to LC_TO_SUPERVISOR
 const [activeTab, setActiveTab] = useState<AssignTab>(
   isSupervisor ? 'PARTICIPANT_TO_LC' : 'LC_TO_SUPERVISOR'
 );
 const [selectedLc, setSelectedLc] = useState<any>(null);
 // State to store filter values for each UserAvatarCard
 const [supervisorFilterValues, setSupervisorFilterValues] = useState<
   Record<string, any>
 >({});
 // State for coaches fetched from API
 const [linkageChampions, setLinkageChampions] = useState<any[]>([]);
 const [isLoadingLCs, setIsLoadingLCs] = useState(false);
 const shouldLoadSupervisorFilters = !isSupervisor;
 
 // Get dynamic supervisor filter options (province select + supervisor paginated-select)
 const { filters: supervisorFilterOptions } = useSupervisorFilterOptions(
   supervisorFilterValues,
   shouldLoadSupervisorFilters
 );

 // selectedSupervisor_item is stored by FilterButton when the supervisor PaginatedSelect fires
 const selectedSupervisor = (supervisorFilterValues.selectSupervisor_item as any) || null;
 
 const [lcFilterValues, setLcFilterValues] = useState<Record<string, any>>({});
const shouldLoadLcScopeFilters =
  activeTab === 'LC_TO_SUPERVISOR' && !!supervisorFilterValues.selectSupervisor;

// Step 2 province/site filters are limited to the selected supervisor's work scope;
// the first province and site are preselected.
const supervisorScopeProvinceIds = useMemo(() => getWorkProvinceIds(selectedSupervisor), [selectedSupervisor]);
const supervisorScopeSiteIds = useMemo(() => getWorkSiteIds(selectedSupervisor), [selectedSupervisor]);
const {
  filters: lcScopeFilterOptions,
  provinceIds: lcProvinceIds,
  siteIds: lcSiteIds,
  ready: lcScopeReady,
} = useScopedProvinceSiteFilters(
  lcFilterValues,
  supervisorScopeProvinceIds,
  supervisorScopeSiteIds,
  shouldLoadLcScopeFilters,
);

// Combine search filter with the scoped province/site filters for Step 2
const AssignLCFilterOptions = [SearchFilter, ...lcScopeFilterOptions];

// selectedSupervisorId: directly from the value stored by PaginatedSelect
const selectedSupervisorId = String(supervisorFilterValues.selectSupervisor || '');
 // State for mapped LCs from API
 const [mappedLCs, setMappedLCs] = useState<any[]>([]);
 const [isLoadingMappedLCs, setIsLoadingMappedLCs] = useState(false);
 // State for participant filters
 const [participantFilterValues, setParticipantFilterValues] = useState<Record<string, any>>({});
 // State to track assigned participants
 const [assignedParticipants, setAssignedParticipants] = useState<any[]>([]);
 const selectedLcId = String(selectedLc?.id || selectedLc?.value || '');
 // State for participants fetched from API
 const [participants, setParticipants] = useState<any[]>([]);
 const [isLoadingParticipants, setIsLoadingParticipants] = useState(false);
const [participantsPage, setParticipantsPage] = useState(1);
const [participantsPageSize, setParticipantsPageSize] = useState(5);
const [participantsTotal, setParticipantsTotal] = useState(0);
const [participantsRefreshKey, setParticipantsRefreshKey] = useState(0);
 // State for mapped participants from API
 const [mappedParticipants, setMappedParticipants] = useState<any[]>([]);
 const [isLoadingMappedParticipants, setIsLoadingMappedParticipants] = useState(false);
 // Pagination state for mapped participants table
 const [mappedParticipantsPage, setMappedParticipantsPage] = useState(1);
 const [mappedParticipantsPageSize, setMappedParticipantsPageSize] = useState(5);
 const [mappedParticipantsTotal, setMappedParticipantsTotal] = useState(0);
 // Pagination state for mapped LCs table
 const [mappedLCsPage, setMappedLCsPage] = useState(1);
 const [mappedLCsPageSize, setMappedLCsPageSize] = useState(5);
 const [mappedLCsTotal, setMappedLCsTotal] = useState(0);
 // Pagination state for the unassigned coaches list (Step 2)
 const [lcsPage, setLcsPage] = useState(1);
 const [lcsPageSize, setLcsPageSize] = useState(5);
 const [lcsTotal, setLcsTotal] = useState(0);
 const [lcsRefreshKey, setLcsRefreshKey] = useState(0);
const shouldLoadParticipantFilters =
  activeTab === 'PARTICIPANT_TO_LC' && !!selectedLcId;

 // Step 2 participant province/site filters are limited to the selected coach's work scope
 // (falling back to the logged-in supervisor's own scope); first province and site are preselected.
 const participantScopeProvinceIds = useMemo(() => {
   const lcScope = getWorkProvinceIds(selectedLc);
   return lcScope.length > 0 ? lcScope : isSupervisor ? getWorkProvinceIds(user) : [];
 }, [selectedLc, isSupervisor, user]);
 const participantScopeSiteIds = useMemo(() => {
   const lcScope = getWorkSiteIds(selectedLc);
   return lcScope.length > 0 ? lcScope : isSupervisor ? getWorkSiteIds(user) : [];
 }, [selectedLc, isSupervisor, user]);
 const {
   filters: participantProvinceSiteFilters,
   provinceIds: participantProvinceIds,
   siteIds: participantSiteIds,
   ready: participantScopeReady,
 } = useScopedProvinceSiteFilters(
   participantFilterValues,
   participantScopeProvinceIds,
   participantScopeSiteIds,
   shouldLoadParticipantFilters,
 );
 const AssignParticipantFilterOptions = [ParticipantSearchFilter, ...participantProvinceSiteFilters];

useEffect(() => {
  setParticipantsPage(1);
}, [
  selectedLcId,
  participantProvinceIds.join(','),
  participantSiteIds.join(','),
  participantFilterValues.search,
]);

useEffect(() => {
  setLcsPage(1);
}, [selectedSupervisorId, lcProvinceIds.join(','), lcSiteIds.join(','), lcFilterValues.search]);

useEffect(() => {
  setMappedLCsPage(1);
}, [selectedSupervisorId, supervisorFilterValues.selectSupervisor]);

 // Fetch function for the supervisor PaginatedSelect in PARTICIPANT_TO_LC tab
 // (no province filter in that tab — loads all supervisors)
 const fetchSupervisorsForSelect = useCallback(
   async ({ page,search, limit }: PaginatedSelectFetchParams): Promise<PaginatedSelectFetchResult> => {
     return getSupervisorOptions({ page, limit, search });
   },
   [],
 );

 // Fetch function for the LC PaginatedSelect in PARTICIPANT_TO_LC tab
 // Fetches LCs mapped to the selected supervisor (or the logged-in supervisor)
 const fetchLCsForSelect = useCallback(
   async ({ page, limit, search }: PaginatedSelectFetchParams): Promise<PaginatedSelectFetchResult> => {
     // @ts-ignore
     const programId = process.env.GLOBAL_LC_PROGRAM_ID;
     const userId = isSupervisor
       ? String(user?.id || user?._id || '')
       : selectedSupervisorId;
     if (!programId || !userId) return { data: [], total: 0 };

     const response = await getMappedLCsForSupervisor({
       userId,
       programId,
       type: 'org_admin',
       page,
       limit,
       search: search || '',
     });
     const data = response.result?.data || [];
     return {
       data: data.map((lc: any) => ({
         labelKey: lc.name || '',
         label: lc.name || '',
         value: String(lc.userId || ''),
         id: lc.userId,
         email: lc.userDetails?.email || '',
         province: lc.userDetails?.province?.label || '',
         site:
           lc.userDetails?.site?.label ||
           lc.userDetails?.district?.label ||
           lc.userDetails?.local_municipality?.label ||
           '',
         status: 'assigned',
         work_provinces: lc.userDetails?.work_provinces ?? lc.work_provinces,
         work_sites: lc.userDetails?.work_sites ?? lc.work_sites,
         province_id: lc.userDetails?.province,
       })),
       total:
         response.total ??
         response.result?.total ??
         response.result?.count ??
         data.length,
     };
   },
   [isSupervisor, selectedSupervisorId, user?.id, user?._id],
 );

 // Handler for supervisor and LC filter changes (combined in Step 1)
 const handleSupervisorFilterChange = (values: Record<string, any>) => {
   // Clear supervisor selection when province changes
   if (values.filterByProvince !== supervisorFilterValues.filterByProvince) {
     values.selectSupervisor = undefined;
     setAssignedParticipants([]);
     setSelectedLc(null);
   }
   // Reset assigned participants and selected LC when supervisor changes (for Participant to LC tab)
   if (values.selectSupervisor !== supervisorFilterValues.selectSupervisor) {
     setAssignedParticipants([]);
     setSelectedLc(null);
     // Clear LC selection when supervisor changes
     values.selectLC = null;
     // Step 2 province/site belong to the previous supervisor's scope
     setLcFilterValues({});
   }
   
  // Handle LC selection from filter
  if (values.selectLC && values.selectLC !== supervisorFilterValues.selectLC) {
    // PaginatedSelect stores the full item as selectLC_item; fall back to loaded list scan
    const nextSelectedLc =
      values.selectLC_item ||
      mappedLCs.find((mappedLc: any) => mappedLc.value === values.selectLC) ||
      linkageChampions.find((availableLc: any) => availableLc.value === values.selectLC);
    if (nextSelectedLc) {
      // Reset assigned participants when LC changes
      if (nextSelectedLc.value !== selectedLc?.value) {
        setAssignedParticipants([]);
      }
      setSelectedLc(nextSelectedLc);
    }
  } else if (!values.selectLC && supervisorFilterValues.selectLC) {
    // LC was cleared
    setSelectedLc(null);
    setAssignedParticipants([]);
  }
   
   setSupervisorFilterValues(values);
 };


 // Handler for LC UserAvatarCard filter changes
 const handleLcFilterChange = (values: Record<string, any>) => {
   setLcFilterValues(values);
 };

 // Handler for when LCs are assigned to supervisor
 const handleAssignLCs = async (selectedLCs: any[]) => {
   try {
     // Get supervisor ID from selected supervisor
     if (!selectedSupervisor) {
       console.error('No supervisor selected');
       return;
     }

     const supervisorId = String((selectedSupervisor as any).id || (selectedSupervisor as any)._id || '');
     if (!supervisorId) {
       console.error('Supervisor ID not found');
       return;
     }

     // Get programId from environment variable
     // @ts-ignore - process.env is injected by webpack DefinePlugin on web, available in React Native
     const programId = process.env.GLOBAL_LC_PROGRAM_ID;
     if (!programId) {
       console.error('GLOBAL_LC_PROGRAM_ID is not defined in environment variables');
       return;
     }

     // Extract LC user IDs from selected LCs
     const assignedUserIds = selectedLCs
       .map((lc) => String(lc.id || lc._id || ''))
       .filter((id) => id !== '');

     if (assignedUserIds.length === 0) {
       console.error('No valid LC IDs found');
       return;
     }

    // Call API to assign LCs to supervisor
    // Service function will throw error if status is not 200 or if response contains error
    await assignLCsToSupervisor({
      userId: supervisorId,
      programId: programId,
      assignedUserIds: assignedUserIds,
      assignedUsersStatus: 'ACTIVE',
    });

    // Refresh mapped LCs from API after assignment
    const mappedResponse = await getMappedLCsForSupervisor({
      userId: supervisorId,
      programId: programId,
      type: 'org_admin',
      page: 1,
      limit: 100,
      search: '',
    });

    const assignTotalCount = mappedResponse.total || mappedResponse.result?.total || mappedResponse.result?.count || 0;
    setMappedLCsTotal(assignTotalCount);

    // Transform API response to match expected format
    const lcs = (mappedResponse.result?.data || []).map((lc: any) => {
      const name = lc.name || '';
      const userId = lc.userId || '';
      const email = lc.userDetails?.email || '';
      const province =
        lc.userDetails?.province?.label ||
        lc.province?.label ||
        '';
      const site =
        lc.userDetails?.site?.label ||
        lc.userDetails?.district?.label ||
        lc.userDetails?.local_municipality?.label ||
        lc.site?.label ||
        '';
      const lcId = `LC-${String(userId).padStart(3, '0')}`;

      return {
        labelKey: name,
        value: String(userId),
        province,
        site,
        status: 'assigned',
        email: email,
        lcId: lcId,
        id: userId,
      };
    });

    setMappedLCs(lcs);
    // Assigned coaches drop out of the unassigned list - reload it
    setLcsRefreshKey((prev) => prev + 1);
    
    // Return success indicator
    return { success: true };
  } catch (error) {
    console.error('Error assigning LCs to supervisor:', error);
    // Re-throw error so it can be caught by the modal handler
    throw error;
  }
 };

 // Filter out mapped LCs from the available list
 const getAvailableLCs = () => {
   const mappedLCValues = new Set(mappedLCs.map(lc => lc.value));
   return linkageChampions.filter((lc: any) => !mappedLCValues.has(lc.value));
 };

 // Handler for when participants are assigned to LC
 const handleAssignParticipants = async (selectedParticipants: any[]) => {
   try {
     // Get LC's user ID from selectedLc
     if (!selectedLc) {
       throw new Error('No LC selected');
     }
     
     const lcId = String(selectedLc.id || selectedLc.value || '');
     if (!lcId) {
       throw new Error('LC ID is missing');
     }
     
     // Get programId from environment variable
     // @ts-ignore - process.env is injected by webpack DefinePlugin on web, available in React Native
     const programId = process.env.GLOBAL_LC_PROGRAM_ID;
     if (!programId) {
       throw new Error('GLOBAL_LC_PROGRAM_ID is not defined in environment variables');
     }
     
     // Extract participant IDs from selectedParticipants
     const participantIds = selectedParticipants.map((p: any) => String(p.id || p.value || '')).filter((id: string) => id);
     
     if (participantIds.length === 0) {
       throw new Error('No valid participant IDs found');
     }
     
     // Call API to assign participants to LC
     await assignParticipantsToLC({
       userId: lcId,
       programId: programId,
       assignedUserIds: participantIds,
       assignedUsersStatus: 'NOT_ONBOARDED',
     });

     // Refresh mapped participants list (below table) after successful assignment
     const mappedResponse = await getMappedParticipantsForLC({
       userId: lcId,
       programId: programId,
       type: 'user',
       page: mappedParticipantsPage,
       limit: mappedParticipantsPageSize,
       search: '',
     });

     const totalCount = mappedResponse.total || mappedResponse.result?.total || mappedResponse.result?.count || 0;
     setMappedParticipantsTotal(totalCount);

     const mappedData = (mappedResponse.result?.data || []).map((participant: any) => {
       const name = participant.name || participant.userDetails?.name || participant.email || 'Unknown';
       const userId = participant.userId || participant.userDetails?.id || '';
       const email = participant.userDetails?.email || participant.email || '';
       const province = participant.userDetails?.province?.label || '-';
       const site =
         participant.userDetails?.site?.label ||
         participant.userDetails?.district?.label ||
         participant.userDetails?.local_municipality?.label ||
         '-';

       return {
         labelKey: name,
         value: String(userId),
         email,
         province,
         site,
         id: userId,
       };
     });

     setMappedParticipants(mappedData);

    // Refresh Step 2 available participants by triggering existing API fetch effect.
    setParticipantsRefreshKey((prev) => prev + 1);
     setAssignedParticipants([]); // reset local assigned tracker; API is source of truth now
     
     // Return success indicator
     return { success: true };
   } catch (error) {
     console.error('Error assigning participants to LC:', error);
     // Re-throw error so it can be caught by the modal handler
     throw error;
   }
 };

// Filter out assigned participants from the available list
const getAvailableParticipants = () => {
  const assignedParticipantValues = new Set(assignedParticipants.map(p => p.value));
  // Use API participants data
  return participants.filter((p: any) => !assignedParticipantValues.has(p.value));
};


 // Fetch unassigned coaches when the supervisor, province, site, search or page changes
 useEffect(() => {
   const fetchLinkageChampions = async () => {
     if (
       activeTab !== 'LC_TO_SUPERVISOR' ||
       !supervisorFilterValues.selectSupervisor
     ) {
       setLinkageChampions([]);
       setLcsTotal(0);
       return;
     }
     // Wait until the preselected province/site are known
     if (!lcScopeReady) return;

     if (!getGlobalProgramId()) {
       setLinkageChampions([]);
       setLcsTotal(0);
       return;
     }

     try {
       setIsLoadingLCs(true);
       const search = lcFilterValues.search;

       const response = await getLinkageChampions({
         page: lcsPage,
         limit: lcsPageSize,
         provinceIds: lcProvinceIds,
         siteIds: lcSiteIds,
         search: search && String(search).trim() ? String(search).trim() : undefined,
       });

       const data = response.result?.data || [];
       setLcsTotal(
         (response as any).total ?? response.result?.total ?? response.result?.count ?? data.length,
       );

       // Transform API response to match expected format
       const lcs = data.map((lc: any) => {
         const name = lc.name || lc.full_name || lc.email || 'Unknown';
         const value = lc.id || lc._id || lc.email || name;
         // Work scope (several provinces/sites), else the single province/site
         const province =
           getWorkLabels(lc.work_provinces ?? lc.userDetails?.work_provinces) ||
           lc.province?.label || '';
         const site =
           getWorkLabels(lc.work_sites ?? lc.userDetails?.work_sites) ||
           lc.site?.label || '';
         // The user's own location, then (on the next line) their province and site
         const location = lc.meta?.location || lc.location || '';
         const provinceSite = [province, site].filter(Boolean).join(' • ');

         return {
           labelKey: name,
           value: String(value),
           location: location,
           provinceSite,
           province,
           site,
           status: 'unassigned',
           email: lc.email || '',
           id: value,
         };
       });

       setLinkageChampions(lcs);
     } catch (error) {
       console.error('Error fetching coaches:', error);
       setLinkageChampions([]);
       setLcsTotal(0);
     } finally {
       setIsLoadingLCs(false);
     }
   };

   fetchLinkageChampions();
// ids are tracked via their joined keys so a new array identity doesn't refetch
// eslint-disable-next-line react-hooks/exhaustive-deps
}, [
  activeTab,
  supervisorFilterValues.selectSupervisor,
  lcScopeReady,
  lcProvinceIds.join(','),
  lcSiteIds.join(','),
  lcFilterValues.search,
  lcsPage,
  lcsPageSize,
  lcsRefreshKey,
]);

 // Fetch mapped LCs when supervisor is selected (or when logged-in user is supervisor)
 useEffect(() => {
   const fetchMappedLCs = async () => {
     // For supervisors, use logged-in user ID; for admins, require supervisor selection
     if (isSupervisor) {
       // Supervisor is logged in - fetch their LCs automatically
       if (!user?.id && !user?._id) {
         setMappedLCs([]);
         return;
       }
     } else {
       // Admin - require supervisor selection
      if (!selectedSupervisorId || !supervisorFilterValues.selectSupervisor) {
       setMappedLCs([]);
       return;
       }
     }

     try {
       setIsLoadingMappedLCs(true);
       // Get programId from environment variable
       // @ts-ignore - process.env is injected by webpack DefinePlugin on web, available in React Native
       const programId = process.env.GLOBAL_LC_PROGRAM_ID;
       
       if (!programId) {
         console.error('GLOBAL_LC_PROGRAM_ID is not defined in environment variables');
         setMappedLCs([]);
         return;
       }

       // Use logged-in user ID for supervisors, selected supervisor ID for admins
       const supervisorId = isSupervisor
         ? String(user?.id || user?._id || '')
        : selectedSupervisorId;
       if (!supervisorId) {
         console.error('Supervisor ID not found');
         setMappedLCs([]);
         return;
       }

       const response = await getMappedLCsForSupervisor({
         userId: supervisorId,
         programId: programId,
         type: 'org_admin',
         page: mappedLCsPage,
         limit: mappedLCsPageSize,
         search: '',
       });

       const totalCount = response.total || response.result?.total || response.result?.count || 0;
       setMappedLCsTotal(totalCount);

       // Transform API response to match expected format
       const lcs = (response.result?.data || []).map((lc: any) => {
         const name = lc.name || '';
         const userId = lc.userId || '';
         const email = lc.userDetails?.email || '';
        // Extract province/site similar to UserManagement table
        const province =
          lc.userDetails?.province?.label ||
          lc.province?.label ||
          '';
        const site =
          lc.userDetails?.site?.label ||
          lc.userDetails?.district?.label ||
          lc.userDetails?.local_municipality?.label ||
          lc.site?.label ||
          '';
         const lcId = `LC-${String(userId).padStart(3, '0')}`;
         
         return {
           labelKey: name,
           value: String(userId),
          province,
          site,
           status: 'assigned',
           email: email,
           lcId: lcId,
           id: userId,
         };
       });
       
       setMappedLCs(lcs);
     } catch (error) {
       console.error('Error fetching mapped LCs:', error);
       setMappedLCs([]);
     } finally {
       setIsLoadingMappedLCs(false);
     }
   };

  fetchMappedLCs();
}, [selectedSupervisorId, supervisorFilterValues.selectSupervisor, isSupervisor, user?.id, user?._id, mappedLCsPage, mappedLCsPageSize]);

// Fetch participants when participant filters change (do NOT refetch on Supervisor/LC dropdown changes)
useEffect(() => {
  const fetchParticipants = async () => {
    // Only fetch participants when in Participant to LC flow and an LC is selected.
    if (activeTab !== 'PARTICIPANT_TO_LC' || !selectedLcId) {
      setParticipants([]);
      setParticipantsTotal(0);
      return;
    }

    try {
      setIsLoadingParticipants(true);
      // Get programId from environment variable
      // @ts-ignore - process.env is injected by webpack DefinePlugin on web, available in React Native
      if (!getGlobalProgramId()) {
        setParticipants([]);
        setParticipantsTotal(0);
        return;
      }

      if (!participantScopeReady) {
        // province/site not resolved yet; the effect re-runs once they are
        return;
      }

      const search = participantFilterValues.search;

      const response = await getUnassignedParticipants({
        page: participantsPage,
        limit: participantsPageSize,
        provinceIds: participantProvinceIds,
        siteIds: participantSiteIds,
        search: search && String(search).trim() ? String(search).trim() : undefined,
      });

      const totalCount =
        (response as any).total || response.result?.total || response.result?.count || 0;
      setParticipantsTotal(totalCount);
      
      // Transform API response to match expected format
      const participantsData = (response.result?.data || []).map((participant: any) => {
        const name = participant.name || participant.full_name || participant.email || 'Unknown';
        const value = String(participant.id || participant._id || participant.email || name);
        const email = participant.email || participant.userDetails?.email || '';
        
        // Extract province and site from userDetails
        const participantProvince = participant.province?.label || participant.userDetails?.province?.label || '';
        const participantSite = participant.site?.label || participant.userDetails?.site?.label || participant.userDetails?.district?.label || participant.userDetails?.local_municipality?.label || '';
        
        // Build location string with province and site
        const locationParts = [];
        if (participantProvince) locationParts.push(participantProvince);
        if (participantSite) locationParts.push(participantSite);
        const location = locationParts.length > 0 ? locationParts.join(' • ') : '';
        
        return {
          labelKey: name,
          value: value,
          location: location,
          province: participantProvince,
          site: participantSite,
          status: 'unassigned',
          email: email,
          id: participant.id || participant._id,
        };
      });
      
      setParticipants(participantsData);
    } catch (error) {
      console.error('Error fetching participants:', error);
      setParticipants([]);
      setParticipantsTotal(0);
    } finally {
      setIsLoadingParticipants(false);
    }
  };

  fetchParticipants();
// ids are tracked via their joined keys so a new array identity doesn't refetch
// eslint-disable-next-line react-hooks/exhaustive-deps
}, [
  activeTab,
  selectedLcId,
  participantsPage,
  participantsPageSize,
  participantScopeReady,
  participantProvinceIds.join(','),
  participantSiteIds.join(','),
  participantFilterValues.search,
  participantsRefreshKey,
]);

// Fetch mapped participants when LC is selected in Participant to LC flow
useEffect(() => {
  const fetchMappedParticipants = async () => {
    // Only fetch when in Participant to LC flow and LC is selected
    if (activeTab !== 'PARTICIPANT_TO_LC' || !selectedLcId) {
      setMappedParticipants([]);
      return;
    }

    try {
      setIsLoadingMappedParticipants(true);
      // Get programId from environment variable
      // @ts-ignore - process.env is injected by webpack DefinePlugin on web, available in React Native
      const programId = process.env.GLOBAL_LC_PROGRAM_ID;
      
      if (!programId) {
        console.error('GLOBAL_LC_PROGRAM_ID is not defined in environment variables');
        setMappedParticipants([]);
        return;
      }
      
      const response = await getMappedParticipantsForLC({
        userId: selectedLcId,
        programId: programId,
        type: 'user',
        page: mappedParticipantsPage,
        limit: mappedParticipantsPageSize,
        search: '',
      });
      
      // Get total count from API response
      const totalCount = response.total || response.result?.total || response.result?.count || 0;
      setMappedParticipantsTotal(totalCount);
      
      // Transform API response to match expected format
      const participantsData = (response.result?.data || []).map((participant: any) => {
        const name = participant.name || participant.userDetails?.name || participant.email || 'Unknown';
        const userId = participant.userId || participant.userDetails?.id || '';
        const email = participant.userDetails?.email || participant.email || '';
        const province = participant.userDetails?.province?.label || '-';
        const site = participant.userDetails?.site?.label || participant.userDetails?.district?.label || participant.userDetails?.local_municipality?.label || '-';
        
        return {
          labelKey: name,
          value: String(userId),
          email: email,
          province: province,
          site: site,
          id: userId,
        };
      });
      
      setMappedParticipants(participantsData);
    } catch (error) {
      console.error('Error fetching mapped participants:', error);
      setMappedParticipants([]);
    } finally {
      setIsLoadingMappedParticipants(false);
    }
  };

  fetchMappedParticipants();
}, [
  activeTab,
  selectedLcId,
  mappedParticipantsPage,
  mappedParticipantsPageSize,
]);

// Define columns for mapped participants table (moved outside conditional render to avoid React hooks error)
const mappedParticipantsColumns: ColumnDef<any>[] = useMemo(() => [
  {
    key: 'participant',
    label: 'admin.assignUsers.participant',
    align: 'left',
    flex: 2,
    mobileConfig: { showColumn: true, showLabel: true, leftRank: 0 },
    render: (item: any) => (
      <HStack {...(AssignUsersStyles.avatarHStack as ViewProps)}>
        <Box {...(AssignUsersStyles.avatarBgStyles as ViewProps)}>
          <Text {...(AssignUsersStyles.avatarFallbackTextStyles as TextProps)}>
            {getInitials(item.labelKey)}
          </Text>
        </Box>
        <VStack space="xs">
          <Text {...(AssignUsersStyles.tableRowNameText as TextProps)}>
            {item.labelKey}
          </Text>
          <Text {...(AssignUsersStyles.tableRowIdText as TextProps)}>
            PAR-{String(item.id || item.value || '').padStart(3, '0')}
          </Text>
        </VStack>
      </HStack>
    ),
  },
  {
    key: 'email',
    label: 'admin.assignUsers.email',
    align: 'left',
    flex: 2,
    mobileConfig: { showColumn: true, showLabel: true, leftRank: 1 },
    render: (item: any) => (
      <Text {...(AssignUsersStyles.tableRowDataText as TextProps)}>
        {item.email || '-'}
      </Text>
    ),
  },
  {
    key: 'province',
    label: 'admin.users.province',
    align: 'left',
    flex: 1.2,
    mobileConfig: { showColumn: true, showLabel: true, leftRank: 2 },
    render: (item: any) => (
      <Text {...(AssignUsersStyles.tableRowDataText as TextProps)}>
        {item.province || '-'}
      </Text>
    ),
  },
  {
    key: 'site',
    label: 'admin.users.site',
    align: 'left',
    flex: 1.2,
    mobileConfig: { showColumn: true, showLabel: true, leftRank: 3 },
    render: (item: any) => (
      <Text {...(AssignUsersStyles.tableRowDataText as TextProps)}>
        {item.site || '-'}
      </Text>
    ),
  },
], []);

// Columns for mapped coaches table (LCs mapped to a supervisor)
const mappedLCsColumns: ColumnDef<any>[] = useMemo(() => [
  {
    key: 'linkageChampion',
    label: 'admin.assignUsers.linkageChampion',
    align: 'left',
    flex: 2,
    mobileConfig: { showColumn: true, showLabel: true, leftRank: 0 },
    render: (lc: any) => (
      <HStack {...(AssignUsersStyles.avatarHStack as ViewProps)}>
        <Box {...(AssignUsersStyles.avatarBgStyles as ViewProps)}>
          <Text {...(AssignUsersStyles.avatarFallbackTextStyles as TextProps)}>
            {getInitials(lc.labelKey)}
          </Text>
        </Box>
        <VStack space="xs">
          <Text {...(AssignUsersStyles.tableRowNameText as TextProps)}>
            {lc.labelKey}
          </Text>
          <Text {...(AssignUsersStyles.tableRowIdText as TextProps)}>
            {lc.lcId}
          </Text>
        </VStack>
      </HStack>
    ),
  },
  {
    key: 'email',
    label: 'admin.assignUsers.email',
    align: 'left',
    flex: 2,
    mobileConfig: { showColumn: true, showLabel: true, leftRank: 1 },
    render: (lc: any) => (
      <Text {...(AssignUsersStyles.tableRowDataText as TextProps)}>
        {lc.email || '-'}
      </Text>
    ),
  },
  {
    key: 'province',
    label: 'admin.users.province',
    align: 'left',
    flex: 2,
    mobileConfig: { showColumn: true, showLabel: true, leftRank: 2 },
    render: (lc: any) => (
      lc.province ? (
        <HStack {...(AssignUsersStyles.locationHStack as ViewProps)}>
          <LucideIcon name="MapPin" size={12} color={theme.tokens.colors.textMutedForeground} />
          <Text {...(AssignUsersStyles.tableRowDataText as TextProps)}>
            {lc.province}
          </Text>
        </HStack>
      ) : (
        <Text {...(AssignUsersStyles.tableRowDataText as TextProps)}>
          -
        </Text>
      )
    ),
  },
  {
    key: 'site',
    label: 'admin.assignUsers.site',
    align: 'left',
    flex: 1,
    mobileConfig: { showColumn: true, showLabel: true, leftRank: 3 },
    render: (lc: any) => (
      <Text {...(AssignUsersStyles.tableRowDataText as TextProps)}>
        {lc.site || '-'}
      </Text>
    ),
  },
], []);

return (
  <VStack space="md" width="100%">
    <TitleHeader
      title="admin.menu.assignUsers"
      description={isSupervisor ? "admin.assignUsers.assignParticipantsToLCsDescription" : "admin.assignUsersDescription"}
      bottom={(
        <HStack space="md" alignItems="center" flexWrap="wrap" gap="$2">
          {!isSupervisor && (
          <Button
            {...(activeTab === 'LC_TO_SUPERVISOR'
              ? titleHeaderStyles.solidButton
              : titleHeaderStyles.outlineButton)}
            onPress={() => setActiveTab('LC_TO_SUPERVISOR')}
          >
            <Text
              {...(activeTab === 'LC_TO_SUPERVISOR'
                ? titleHeaderStyles.solidButtonText
                : titleHeaderStyles.outlineButtonText)}
            >
              {t('admin.actions.lctosupervisior')}
            </Text>
          </Button>
          )}


          <Button
            {...(activeTab === 'PARTICIPANT_TO_LC'
              ? titleHeaderStyles.solidButton
              : titleHeaderStyles.outlineButton)}
            onPress={() => setActiveTab('PARTICIPANT_TO_LC')}
          >
            <Text
              {...(activeTab === 'PARTICIPANT_TO_LC'
                ? titleHeaderStyles.solidButtonText
                : titleHeaderStyles.outlineButtonText)}
            >
              {t('admin.actions.participanttolc')}
            </Text>
          </Button>

          {isSupervisor && (
          <Button
            {...(activeTab === 'PARTICIPANT_REASSIGN'
              ? titleHeaderStyles.solidButton
              : titleHeaderStyles.outlineButton)}
            onPress={() => setActiveTab('PARTICIPANT_REASSIGN')}
          >
            <LucideIcon
              name="ArrowLeftRight"
              size={16}
              color={activeTab === 'PARTICIPANT_REASSIGN' ? 'white' : theme.tokens.colors.primary500}
            />
            <Text
              {...(activeTab === 'PARTICIPANT_REASSIGN'
                ? titleHeaderStyles.solidButtonText
                : titleHeaderStyles.outlineButtonText)}
            >
              {t('admin.actions.participantreassign', 'Participant Reassign')}
            </Text>
          </Button>
          )}
        </HStack>
      )}
    />

    <MissingProgramIdBanner />

    {isSupervisor && activeTab === 'PARTICIPANT_REASSIGN' && <ParticipantReassign />}

    {activeTab === 'LC_TO_SUPERVISOR' && (
      <>
        <UserAvatarCard
          title="admin.assignUsers.step1SelectSupervisor"
          description="admin.assignUsers.filterByProvince"
          filterOptions={supervisorFilterOptions}
          onChange={handleSupervisorFilterChange}
          selectedValues={{
            ...supervisorFilterValues,
            selectedSupervisorData: selectedSupervisor, // Pass full supervisor object
          }}
          showSelectedCard={!!supervisorFilterValues.selectSupervisor}
          showLcList={false}
        />

        {supervisorFilterValues.selectSupervisor && (
          <>
            <UserAvatarCard
              title="admin.assignUsers.step2AssignLinkageChampions"
              description="admin.assignUsers.filterByGeography"
              filterOptions={AssignLCFilterOptions}
              onChange={handleLcFilterChange}
              selectedValues={{
                ...lcFilterValues,
                selectedSupervisorData: selectedSupervisor, // Pass full supervisor object
                selectSupervisor: supervisorFilterValues.selectSupervisor, // Pass supervisor ID as fallback
              }}
              showLcList={true}
              onAssign={handleAssignLCs}
              isLoading={isLoadingLCs}
              lcList={getAvailableLCs()}
              paginationConfig={{
                page: lcsPage,
                pageSize: lcsPageSize,
                total: lcsTotal,
                onPageChange: setLcsPage,
                onPageSizeChange: (size: number) => {
                  setLcsPage(1);
                  setLcsPageSize(size);
                },
              }}
            />

            {/* List of LCs Mapped to Supervisor from API */}
            <Card {...(AssignUsersStyles.tableCardStyles as ViewProps)}>
              <VStack width="100%">
                <VStack space="xs">
                  <Text {...(AssignUsersStyles.tableTitleText as TextProps)}>
                    {t('admin.assignUsers.listOfLcsMappedToSupervisor')}
                  </Text>
                  <Text {...(AssignUsersStyles.tableSubtitleText as TextProps)}>
                    {t('admin.assignUsers.currentLcAssignmentsFor').replace(
                      '{{supervisor}}',
                      (selectedSupervisor as any)?.name || supervisorFilterValues.selectSupervisor || 'Supervisor'
                    )}
                  </Text>
                </VStack>

                <Box marginTop="$6">
                  <DataTable
                    data={mappedLCs || []}
                    columns={mappedLCsColumns}
                    getRowKey={(item: any) => item.value}
                    isLoading={isLoadingMappedLCs}
                    emptyMessage="common.noDataFound"
                    responsive={false}
                    minWidth={800}
                    pagination={{
                      enabled: true,
                      pageSize: mappedLCsPageSize,
                      maxPageNumbers: 5,
                      showPageSizeSelector: true,
                      pageSizeOptions: [5, 10, 25, 50],
                      serverSide: {
                        total: mappedLCsTotal,
                        count: mappedLCsPage,
                      },
                    }}
                    onPageChange={setMappedLCsPage}
                    onPageSizeChange={(size: number) => {
                      setMappedLCsPageSize(size);
                      setMappedLCsPage(1);
                    }}
                  />
                </Box>
              </VStack>
            </Card>
          </>
        )}
      </>
    )}

    {activeTab === 'PARTICIPANT_TO_LC' && (
      <>
        <UserAvatarCard
          title={isSupervisor ? "admin.assignUsers.step1SelectLC" : "admin.assignUsers.step1SelectSupervisorAndLC"}
          description={isSupervisor ? "admin.assignUsers.chooseLC" : "admin.assignUsers.chooseSupervisor"}
          filterOptions={[
            // Supervisor paginated-select — only for admins (not supervisors)
            ...(isSupervisor ? [] : [{
              nameKey: 'admin.filters.selectSupervisor',
              attr: 'selectSupervisor',
              type: 'paginated-select',
              placeholderKey: 'admin.filters.chooseSupervisor',
              fetchFn: fetchSupervisorsForSelect,
              pageSize: 20,
              showSearch: true,
            }]),
            // LC paginated-select — depends on selected supervisor; resets when supervisor changes
            {
              nameKey: 'admin.filters.selectLC',
              attr: 'selectLC',
              type: 'paginated-select',
              placeholderKey: 'admin.filters.chooseLC',
              fetchFn: fetchLCsForSelect,
              dependencyAttr: 'selectSupervisor',
              dependencyKey: isSupervisor
                ? String(user?.id || user?._id || '')
                : (selectedSupervisorId || null),
              disabled: !isSupervisor && !selectedSupervisorId,
              pageSize: 20,
              showSearch: true,
            },
          ]}
          onChange={handleSupervisorFilterChange}
          selectedValues={{ ...supervisorFilterValues, selectLC: selectedLc?.value }}
          showSelectedCard={false}
          showLcList={false}
        />

        {selectedLc && (
          <>
            <UserAvatarCard
              title="admin.assignUsers.step2AssignParticipants"
              description="admin.assignUsers.filterAndSelectParticipants"
              filterOptions={AssignParticipantFilterOptions}
              onChange={(values) => setParticipantFilterValues(values)}
              selectedValues={{ ...participantFilterValues, selectedLc }}
              showLcList={true}
              isParticipantList={true}
              isLoading={isLoadingParticipants}
              lcList={getAvailableParticipants().map((p: any) => {
                // Build location string with province and site
                const locationParts = [];
                if (p.province) locationParts.push(p.province);
                if (p.site) locationParts.push(p.site);
                const location = locationParts.length > 0 ? locationParts.join(' • ') : '';
                
                return {
                  labelKey: p.labelKey,
                  value: p.value,
                  location: location,
                  province: p.province,
                  site: p.site,
                  status: p.status,
                };
              })}
            paginationConfig={{
              page: participantsPage,
              pageSize: participantsPageSize,
              total: participantsTotal,
              onPageChange: setParticipantsPage,
              onPageSizeChange: (size: number) => {
                setParticipantsPage(1);
                setParticipantsPageSize(size);
              },
            }}
              onAssign={handleAssignParticipants}
            />

            {/* Hardcoded List of Participants Mapped to LC - TODO: Replace with API data */}
            <Card {...(AssignUsersStyles.tableCardStyles as ViewProps)}>
              <VStack space="md" width="100%">
                <VStack space="sm">
                  <Text {...(AssignUsersStyles.tableTitleText as TextProps)}>
                    {t('admin.assignUsers.listOfParticipantsMappedToLc')}
                  </Text>
                  <Text {...(AssignUsersStyles.tableSubtitleText as TextProps)}>
                    {t('admin.assignUsers.currentParticipantAssignmentsFor').replace(
                      '{{lc}}',
                      selectedLc?.labelKey || 'LC'
                    )}
                  </Text>
                </VStack>

                <Box marginTop="$6">
                  <DataTable
                    data={mappedParticipants || []}
                    columns={mappedParticipantsColumns}
                    getRowKey={(item: any) => item.value}
                    isLoading={isLoadingMappedParticipants}
                    emptyMessage="common.noDataFound"
                    responsive={false}
                    minWidth={800}
                    pagination={{
                      enabled: true,
                      pageSize: mappedParticipantsPageSize,
                      maxPageNumbers: 5,
                      showPageSizeSelector: true,
                      pageSizeOptions: [5, 10, 25, 50],
                      serverSide: {
                        total: mappedParticipantsTotal,
                        count: mappedParticipantsPage,
                      },
                    }}
                    onPageChange={setMappedParticipantsPage}
                    onPageSizeChange={(size: number) => {
                      setMappedParticipantsPageSize(size);
                      setMappedParticipantsPage(1); // Reset to first page when page size changes
                    }}
                  />
                </Box>
              </VStack>
            </Card>
          </>
        )}
      </>
    )}
   </VStack>
 );
};


export default AssignUsersScreen;