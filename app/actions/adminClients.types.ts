export interface ProjectInputDTO {
  id?: string;
  name: string;
  domain?: string;
  description?: string;
  setupAmount: number;
  installments: Array<{
    id?: string;
    amount: number;
    scheduledDate: string;
    billingMonth?: string;
    description: string;
  }>;
  sustainabilityPlan: "NONE" | "ESSENTIAL" | "DEVELOPMENT" | "ADVANCED" | "CUSTOM";
  customPlanAmount?: number;
  sustainabilityStartDate?: string;
}

export interface ClientDTO {
  fullName: string;
  primaryEmail: string;
  secondaryEmail?: string;
  password?: string;
  phone?: string;
  document?: string;
  companyName?: string;
  address?: string;
  billingDay?: number;
  autentiqueDocId?: string;
  projects: ProjectInputDTO[];
}
