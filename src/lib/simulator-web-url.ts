// Dirección pública del simulador en este entorno (la misma que se usa para CORS).
// Solo para código de servidor: las páginas la pasan como prop a los botones.
export const getSimulatorWebUrl = () =>
  process.env.SIMULATOR_WEB_ORIGIN?.trim().replace(/\/+$/, "") ||
  "https://simulador.soulsinxtinction.com";
