import {
  ApplicationSection,
  ApplicationSectionGroup,
  ApplicationSectionGroupId,
  ApplicationSectionId,
} from './application-section';

export const APPLICATION_SECTION_GROUPS = [
  { id: 'overview', label: 'Vista general' },
  { id: 'sales', label: 'Ventas' },
  { id: 'catalogAndCosts', label: 'Catálogo y costos' },
  { id: 'operations', label: 'Operación' },
  { id: 'insights', label: 'Análisis' },
] as const satisfies readonly ApplicationSectionGroup[];

export const APPLICATION_SECTIONS: readonly ApplicationSection[] = [
  {
    id: 'home',
    groupId: 'overview',
    label: 'Inicio',
    path: '',
    icon: 'home',
    description: 'Entrada principal para revisar las áreas disponibles de Agenda KJG.',
    availability: 'available',
  },
  {
    id: 'quotes',
    groupId: 'sales',
    label: 'Cotizaciones',
    badgeLabel: 'NEW',
    path: 'cotizaciones',
    icon: 'request_quote',
    description: 'Preparará presupuestos claros para pedidos y eventos antes de confirmarlos.',
    availability: 'available',
  },
  {
    id: 'orders',
    groupId: 'sales',
    label: 'Pedidos',
    path: 'pedidos',
    icon: 'receipt_long',
    description: 'Organizará pedidos confirmados, entregas y seguimiento del trabajo diario.',
    availability: 'comingSoon',
  },
  {
    id: 'customers',
    groupId: 'sales',
    label: 'Clientes',
    badgeLabel: 'NEW',
    path: 'clientes',
    icon: 'group',
    description: 'Reunirá datos de clientes para dar seguimiento a solicitudes y entregas.',
    availability: 'available',
  },
  {
    id: 'history',
    groupId: 'sales',
    label: 'Historial',
    path: 'historial',
    icon: 'history',
    description: 'Mostrará la memoria de trabajos realizados y movimientos relevantes.',
    availability: 'comingSoon',
  },
  {
    id: 'products',
    groupId: 'catalogAndCosts',
    label: 'Productos',
    badgeLabel: 'NEW',
    path: 'productos',
    icon: 'bakery_dining',
    description: 'Administrará el catálogo de productos de repostería y manualidades.',
    availability: 'available',
  },
  {
    id: 'recipesAndCosts',
    groupId: 'catalogAndCosts',
    label: 'Recetas y costos',
    path: 'recetas-y-costos',
    icon: 'menu_book',
    description: 'Ayudará a calcular recetas, insumos y costos de elaboración.',
    availability: 'comingSoon',
  },
  {
    id: 'toppers',
    groupId: 'catalogAndCosts',
    label: 'Toppers',
    path: 'toppers',
    icon: 'content_cut',
    description: 'Organizará diseños, materiales y solicitudes de toppers personalizados.',
    availability: 'comingSoon',
  },
  {
    id: 'inventory',
    groupId: 'operations',
    label: 'Inventario',
    path: 'inventario',
    icon: 'inventory_2',
    description: 'Controlará existencias de ingredientes, materiales y empaques.',
    availability: 'comingSoon',
  },
  {
    id: 'purchases',
    groupId: 'operations',
    label: 'Compras',
    path: 'compras',
    icon: 'shopping_bag',
    description: 'Registrará compras necesarias para abastecer pedidos y producción.',
    availability: 'comingSoon',
  },
  {
    id: 'calendarAndReminders',
    groupId: 'operations',
    label: 'Calendario y recordatorios',
    path: 'calendario-y-recordatorios',
    icon: 'event_note',
    description: 'Ubicará fechas importantes, entregas y recordatorios de trabajo.',
    availability: 'comingSoon',
  },
  {
    id: 'reports',
    groupId: 'insights',
    label: 'Reportes',
    path: 'reportes',
    icon: 'insights',
    description: 'Presentará resúmenes útiles cuando existan datos reales de operación.',
    availability: 'comingSoon',
  },
] as const;

export interface ApplicationNavigationGroup {
  readonly id: ApplicationSectionGroupId;
  readonly label: string;
  readonly sections: readonly ApplicationSection[];
}

export const APPLICATION_NAVIGATION_GROUPS = APPLICATION_SECTION_GROUPS.map((group) => ({
  ...group,
  sections: APPLICATION_SECTIONS.filter((section) => section.groupId === group.id),
})) satisfies readonly ApplicationNavigationGroup[];

export function findApplicationSection(id: ApplicationSectionId): ApplicationSection {
  const section = APPLICATION_SECTIONS.find((candidate) => candidate.id === id);
  if (section === undefined) {
    throw new Error(`Unknown application section: ${id}`);
  }
  return section;
}
