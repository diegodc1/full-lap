export interface MenuItem {
  label: string;
  icon: string;
  path: string;
}

export interface MenuGroup {
  label: string;
  items: MenuItem[];
}

/** A new admin page is one line here plus its route in admin.routes.ts. */
export const ADMIN_MENU: MenuGroup[] = [
  {
    label: 'Revisão',
    items: [
      { label: 'Importações', icon: 'pi pi-cloud-download', path: 'importacoes' },
      { label: 'Classificações', icon: 'pi pi-trophy', path: 'classificacoes' },
      { label: 'Propostas de circuito', icon: 'pi pi-map-marker', path: 'propostas-circuitos' },
      { label: 'Fotos dos circuitos', icon: 'pi pi-images', path: 'fotos-circuitos' },
      { label: 'Propostas de transmissão', icon: 'pi pi-video', path: 'propostas-transmissoes' },
      { label: 'Automações', icon: 'pi pi-cog', path: 'automacoes' },
    ],
  },
  {
    label: 'Cadastros',
    items: [
      { label: 'Categorias', icon: 'pi pi-tags', path: 'categorias' },
      { label: 'Circuitos', icon: 'pi pi-map', path: 'circuitos' },
      { label: 'Transmissões', icon: 'pi pi-video', path: 'transmissoes' },
      { label: 'Regras de transmissão', icon: 'pi pi-sliders-h', path: 'regras-transmissoes' },
      { label: 'Temporadas', icon: 'pi pi-calendar', path: 'temporadas' },
      { label: 'Eventos e sessões', icon: 'pi pi-flag', path: 'eventos' },
    ],
  },
  {
    label: 'Conteúdo',
    items: [{ label: 'Notícias', icon: 'pi pi-megaphone', path: 'noticias' }],
  },
];
