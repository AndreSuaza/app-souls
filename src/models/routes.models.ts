export interface Route {
  name: string;
  path?: string;
  menu?: Route[];
  navTone?: "gold";
  external?: boolean;
}

export const Routes: Route[] = [
  {
    name: "Juega",
    menu: [
      {
        path: "/como-jugar",
        name: "Aprende a jugar",
      },
      {
        path: "/eventos",
        name: "Eventos",
      },
      {
        path: "https://simulador.soulsinxtinction.com",
        name: "Simulador",
        external: true,
      },
      {
        path: "/laboratorio",
        name: "Crea tu mazo",
      },
    ],
  },
  {
    name: "Comunidad",
    menu: [
      {
        path: "/torneos",
        name: "Torneos",
      },
      {
        path: "/mazos",
        name: "Mazos",
      },
      {
        path: "/boveda",
        name: "Bóveda",
      },
      {
        path: "/tiendas",
        name: "Hobby Center",
      },
    ],
  },
  {
    path: "/noticias",
    name: "Noticias",
  },
  {
    path: "/productos",
    name: "Productos",
  },
  {
    path: "/cartas",
    name: "Cartas",
  },
];
