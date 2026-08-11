export type ApplicationSectionId =
  | 'home'
  | 'quotes'
  | 'orders'
  | 'customers'
  | 'history'
  | 'products'
  | 'recipesAndCosts'
  | 'toppers'
  | 'inventory'
  | 'purchases'
  | 'calendarAndReminders'
  | 'reports';

export type ApplicationSectionGroupId =
  'overview' | 'sales' | 'catalogAndCosts' | 'operations' | 'insights';

export type ApplicationSectionAvailability = 'available' | 'comingSoon';

export interface ApplicationSectionGroup {
  readonly id: ApplicationSectionGroupId;
  readonly label: string;
}

export interface ApplicationSection {
  readonly id: ApplicationSectionId;
  readonly groupId: ApplicationSectionGroupId;
  readonly label: string;
  readonly badgeLabel?: string;
  readonly path: string;
  readonly icon: string;
  readonly description: string;
  readonly availability: ApplicationSectionAvailability;
}
