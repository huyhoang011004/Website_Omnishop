import { createContext, useContext } from 'react';

export interface BranchScopeValue {
  activeBranchId: string | null;
  activeBranchName: string | null;
  isBranchLocked: boolean;
  multiBranchEnabled: boolean;
  defaultBranchId: string | null;
}

export const DEFAULT_BRANCH_SCOPE: BranchScopeValue = {
  activeBranchId: null,
  activeBranchName: null,
  isBranchLocked: false,
  multiBranchEnabled: true,
  defaultBranchId: null,
};

export const BranchScopeContext = createContext<BranchScopeValue>(DEFAULT_BRANCH_SCOPE);

export function useBranchScope(): BranchScopeValue {
  return useContext(BranchScopeContext);
}
