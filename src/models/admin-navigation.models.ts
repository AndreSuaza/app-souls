export type AdminStaffRole = "admin" | "store" | "news";

export type AdminModuleTab = {
  label: string;
  href: string;
  roles?: AdminStaffRole[];
};

export type AdminModule = {
  id: string;
  label: string;
  href: string;
  // Prefijos de ruta que pertenecen al módulo, además de `href`.
  paths: string[];
  roles: AdminStaffRole[];
  tabs: AdminModuleTab[];
};

export type AdminNavGroup = {
  id: string;
  label: string;
  modules: AdminModule[];
};

export const ADMIN_HOME_PATH = "/admin";

const ADMIN_ONLY: AdminStaffRole[] = ["admin"];

export const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  {
    id: "catalog",
    label: "Catálogo",
    modules: [
      {
        id: "cartas",
        label: "Cartas",
        href: "/admin/cartas",
        paths: ["/admin/cartas"],
        roles: ADMIN_ONLY,
        tabs: [
          { label: "Catálogo", href: "/admin/cartas" },
          { label: "Importar", href: "/admin/cartas/importar-cartas" },
          {
            label: "Numeración disponible",
            href: "/admin/cartas/numeracion-disponible",
          },
          {
            label: "Actualizar imágenes",
            href: "/admin/cartas/actualizar-imagenes",
          },
        ],
      },
      {
        id: "productos",
        label: "Productos",
        href: "/admin/productos",
        paths: ["/admin/productos"],
        roles: ADMIN_ONLY,
        tabs: [
          { label: "Todos los productos", href: "/admin/productos" },
          { label: "Crear producto", href: "/admin/productos/crear-producto" },
        ],
      },
      {
        id: "medios",
        label: "Imágenes y cosméticos",
        href: "/admin/medios",
        paths: ["/admin/medios"],
        roles: ADMIN_ONLY,
        tabs: [],
      },
    ],
  },
  {
    id: "competitive",
    label: "Competitivo",
    modules: [
      {
        id: "torneos",
        label: "Torneos",
        href: "/admin/torneos",
        paths: ["/admin/torneos"],
        roles: ["admin", "store"],
        tabs: [
          {
            label: "Resumen",
            href: "/admin/torneos/dashboard",
            roles: ADMIN_ONLY,
          },
          { label: "Todos los torneos", href: "/admin/torneos" },
          { label: "Crear torneo", href: "/admin/torneos/crear-torneo" },
        ],
      },
      {
        id: "eventos",
        label: "Eventos",
        href: "/admin/eventos",
        paths: ["/admin/eventos"],
        roles: ADMIN_ONLY,
        tabs: [
          { label: "Todos los eventos", href: "/admin/eventos" },
          { label: "Crear evento", href: "/admin/eventos/crear-evento" },
        ],
      },
      {
        id: "temporadas",
        label: "Temporadas y PV",
        href: "/admin/temporadas",
        paths: ["/admin/temporadas", "/admin/pv"],
        roles: ADMIN_ONLY,
        tabs: [
          { label: "Temporada", href: "/admin/temporadas" },
          { label: "Puntos de victoria", href: "/admin/pv/dashboard" },
        ],
      },
    ],
  },
  {
    id: "community",
    label: "Comunidad",
    modules: [
      {
        id: "usuarios",
        label: "Usuarios",
        href: "/admin/usuarios",
        paths: ["/admin/usuarios"],
        roles: ADMIN_ONLY,
        tabs: [
          { label: "Resumen", href: "/admin/usuarios/dashboard" },
          { label: "Todos los usuarios", href: "/admin/usuarios" },
        ],
      },
      {
        id: "mazos",
        label: "Mazos",
        href: "/admin/mazos",
        paths: ["/admin/mazos"],
        roles: ADMIN_ONLY,
        tabs: [
          { label: "Mazos estructurados", href: "/admin/mazos" },
          { label: "Laboratorio", href: "/admin/mazos/laboratorio" },
        ],
      },
      {
        id: "noticias",
        label: "Noticias",
        href: "/admin/noticias",
        paths: ["/admin/noticias"],
        roles: ["admin", "news"],
        tabs: [
          { label: "Todas las noticias", href: "/admin/noticias" },
          { label: "Crear noticia", href: "/admin/noticias/crear-noticia" },
        ],
      },
    ],
  },
  {
    id: "rewards",
    label: "Recompensas",
    modules: [
      {
        id: "pase",
        label: "Pase de batalla",
        href: "/admin/pase-batalla",
        paths: ["/admin/pase-batalla"],
        roles: ADMIN_ONLY,
        tabs: [
          { label: "Pase y niveles", href: "/admin/pase-batalla" },
          {
            label: "Entregas en tienda",
            href: "/admin/pase-batalla/entregas",
          },
          {
            label: "Progreso de jugadores",
            href: "/admin/pase-batalla/progreso-jugadores",
          },
        ],
      },
      /*
       * La tienda sigue oculta. Cuando se reactive va en este grupo:
       * /admin/tienda, /admin/tienda/ventas, /admin/tienda/configuracion
       * y /admin/pase-batalla/entregas-tienda como pestaña del pase.
       */
    ],
  },
  {
    id: "simulator",
    label: "Simulador",
    modules: [
      {
        id: "simulador",
        label: "Simulador",
        href: "/admin/simulador/dashboard",
        paths: ["/admin/simulador"],
        roles: ADMIN_ONLY,
        tabs: [
          { label: "Resumen", href: "/admin/simulador/dashboard" },
          {
            label: "Administración",
            href: "/admin/simulador/administracion",
          },
        ],
      },
    ],
  },
];

const isStaffRole = (role?: string | null): role is AdminStaffRole =>
  role === "admin" || role === "store" || role === "news";

const normalizePath = (pathname: string) =>
  pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;

// Grupos y pestañas que el rol puede abrir; sin rol válido no hay menú.
export const getAdminNavigation = (role?: string | null): AdminNavGroup[] => {
  if (!isStaffRole(role)) return [];

  return ADMIN_NAV_GROUPS.map((group) => ({
    ...group,
    modules: group.modules
      .filter((adminModule) => adminModule.roles.includes(role))
      .map((adminModule) => ({
        ...adminModule,
        tabs: adminModule.tabs.filter(
          (tab) => !tab.roles || tab.roles.includes(role),
        ),
      })),
  })).filter((group) => group.modules.length > 0);
};

export const findAdminModule = (
  groups: AdminNavGroup[],
  pathname: string,
): { group: AdminNavGroup; module: AdminModule } | null => {
  const current = normalizePath(pathname);

  for (const group of groups) {
    for (const adminModule of group.modules) {
      const matches = adminModule.paths.some(
        (path) => current === path || current.startsWith(`${path}/`),
      );
      if (matches) return { group, module: adminModule };
    }
  }

  return null;
};

// Las pestañas solo aparecen en las rutas que son una pestaña: en un detalle
// (por ejemplo, la gestión de un torneo) la pantalla ya trae las suyas.
export const findAdminActiveTab = (
  adminModule: AdminModule,
  pathname: string,
): AdminModuleTab | null => {
  const current = normalizePath(pathname);
  return adminModule.tabs.find((tab) => tab.href === current) ?? null;
};

// Primera pantalla que puede abrir cada rol al entrar al panel.
export const getAdminLandingPath = (role?: string | null) => {
  if (role === "admin") return ADMIN_HOME_PATH;
  return getAdminNavigation(role)[0]?.modules[0]?.href ?? "/";
};
