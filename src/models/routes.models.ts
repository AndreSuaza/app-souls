export interface Route {
  name: string;
  path?: string;
  menu?: Route[];
  navTone?: "gold";
  external?: boolean;
}

export const Routes: Route[] = [
  {
    name: "Juega Souls",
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
        path: "/jugadores",
        name: "Top de jugadores",
      },
      {
        path: "/mazos",
        name: "Mazos",
      },
      {
        path: "/boveda",
        name: "Bóveda - Precio de cartas",
      },
      {
        path: "/tiendas",
        name: "Centros de Experiencia",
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
