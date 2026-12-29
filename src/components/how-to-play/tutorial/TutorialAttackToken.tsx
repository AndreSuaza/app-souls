// Ficha de ataque: la tiene el Atacante y cambia de manos al final del
// turno. Lleva marca de animación para que se vea pasar de un lado a otro.
export const TutorialAttackToken = () => (
  <div
    data-flip-id="attack-token"
    role="img"
    aria-label="Ficha de ataque"
    title="Ficha de ataque"
    className="grid h-6 w-6 place-items-center rounded-full bg-six-pink text-white shadow-[0_0_0_2px_rgb(255_255_255/0.85),0_4px_10px_rgb(0_0_0/0.5)] sm:h-10 sm:w-10"
  >
    {/* Dos espadas cruzadas; dibujadas aquí para no cargar otro juego de iconos. */}
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-3.5 w-3.5 sm:h-5 sm:w-5"
      aria-hidden="true"
    >
      <path d="M4 4l11 11M4 4v3.5M4 4h3.5M13 17l4-4M16.5 16.5L20 20" />
      <path d="M20 4L9 15M20 4v3.5M20 4h-3.5M11 17l-4-4M7.5 16.5L4 20" />
    </svg>
  </div>
);
