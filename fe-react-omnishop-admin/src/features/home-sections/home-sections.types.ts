export interface HomeSectionCategoryRef {
  _id: string;
  name: string;
  slug: string;
}

export interface HomeSection {
  _id: string;
  title: string;
  subtitle?: string;
  category?: HomeSectionCategoryRef | string | null;
  brandFilter: string[];
  themeColor: string;
  limit: number;
  order: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface HomeSectionPayload {
  title: string;
  subtitle?: string;
  category?: string | null;
  brandFilter?: string[];
  themeColor?: string;
  limit?: number;
  order?: number;
  isActive?: boolean;
}

export interface HomeSectionListResponse {
  success: boolean;
  data: HomeSection[];
}

export interface HomeSectionMutationResponse {
  success: boolean;
  message?: string;
  data?: HomeSection;
}
