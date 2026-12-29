import type { Metadata } from "next";
import { HowToPlayTutorial } from "@/components/how-to-play/tutorial/HowToPlayTutorial";
import { TUTORIAL_CHAPTERS } from "@/components/how-to-play/tutorial/tutorial-script";

export const metadata: Metadata = {
  title: "Aprende a jugar Souls In Xtinction TCG | Tutorial interactivo",
  description:
    "Aprende a jugar Souls In Xtinction con una partida guiada sobre el tablero: mazos, inicio de partida, fases del turno, jugar cartas y combate.",
  openGraph: {
    title: "Aprende a jugar Souls In Xtinction TCG | Tutorial interactivo",
    description:
      "Una partida guiada, paso a paso, para aprender las reglas esenciales de Souls In Xtinction TCG.",
    url: "https://soulsinxtinction.com/como-jugar",
    siteName: "Souls In Xtinction",
    images: [
      {
        url: "https://soulsinxtinction.com/souls-in-xtinction.webp",
        width: 800,
        height: 600,
        alt: "Aprende a jugar Souls In Xtinction TCG",
      },
    ],
    locale: "es_ES",
    type: "website",
  },
};

export default function ComoJugarPage() {
  return (
    <>
      <HowToPlayTutorial />

      {/* Transcripción del tutorial para lectores de pantalla y buscadores. La
          página no la muestra: todo ocurre sobre el tablero. */}
      <section className="sr-only" aria-label="Transcripción del tutorial">
        <h2>Aprende a jugar Souls In Xtinction paso a paso</h2>
        {TUTORIAL_CHAPTERS.map((chapter) => (
          <div key={chapter.id}>
            <h3>{chapter.title}</h3>
            <ol>
              {chapter.steps.map((step) => (
                <li key={step.text}>{step.text}</li>
              ))}
            </ol>
          </div>
        ))}
      </section>
    </>
  );
}
