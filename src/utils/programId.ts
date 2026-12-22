// process.env is injected at build time (webpack DefinePlugin on web). DefinePlugin only replaces the
// literal `process.env.GLOBAL_LC_PROGRAM_ID`, so no optional chaining / destructuring here.
declare const process: { env: Record<string, string | undefined> };

/** GLOBAL_LC_PROGRAM_ID — REQUIRED for the program screens to function ('' when not configured). */
export const getGlobalProgramId = (): string => process.env.GLOBAL_LC_PROGRAM_ID || '';
