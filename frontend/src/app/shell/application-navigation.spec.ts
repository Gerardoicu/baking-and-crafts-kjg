import {
  APPLICATION_NAVIGATION_GROUPS,
  APPLICATION_SECTION_GROUPS,
  APPLICATION_SECTIONS,
  findApplicationSection,
} from './application-navigation';

describe('application navigation', () => {
  it('defines the approved user-facing sections in order', () => {
    expect(APPLICATION_SECTIONS.map((section) => section.label)).toEqual([
      'Inicio',
      'Cotizaciones',
      'Pedidos',
      'Clientes',
      'Historial',
      'Productos',
      'Recetas y costos',
      'Toppers',
      'Inventario',
      'Compras',
      'Calendario y recordatorios',
      'Reportes',
    ]);
  });

  it('keeps section ids and route paths unique', () => {
    const sectionIds = APPLICATION_SECTIONS.map((section) => section.id);
    const paths = APPLICATION_SECTIONS.map((section) => section.path);

    expect(new Set(sectionIds).size).toBe(sectionIds.length);
    expect(new Set(paths).size).toBe(paths.length);
  });

  it('groups every section under an approved navigation group', () => {
    const groupIds = new Set(APPLICATION_SECTION_GROUPS.map((group) => group.id));
    const groupedSectionCount = APPLICATION_NAVIGATION_GROUPS.reduce(
      (count, group) => count + group.sections.length,
      0,
    );

    expect(APPLICATION_SECTIONS.every((section) => groupIds.has(section.groupId))).toBe(true);
    expect(groupedSectionCount).toBe(APPLICATION_SECTIONS.length);
  });

  it('defines honest availability and descriptions for unfinished sections', () => {
    const unfinishedSections = APPLICATION_SECTIONS.filter(
      (section) => section.availability === 'comingSoon',
    );

    expect(unfinishedSections.length).toBe(APPLICATION_SECTIONS.length - 4);
    expect(findApplicationSection('products').availability).toBe('available');
    expect(findApplicationSection('quotes').availability).toBe('available');
    expect(findApplicationSection('customers').availability).toBe('available');
    expect(unfinishedSections.every((section) => section.description.length > 24)).toBe(true);
    expect(findApplicationSection('customers').label).toBe('Clientes');
  });

  it('marks only the newly implemented business modules with a reusable menu badge', () => {
    const badgedSections = APPLICATION_SECTIONS
      .filter((section) => section.badgeLabel === 'NEW')
      .map((section) => section.id);

    expect(badgedSections).toEqual(['quotes', 'customers', 'products']);
  });
});
