import { YoutubeList } from "@/components/home/YoutubeList";
import { SixSectionHeading } from "@/components/ui/six/SixSectionHeading";

const creators = [
  { name: "Herosbran", playlistId: "PLBSLhQCb0owr3A8x_-Q0QTyJh4Z_wFXKa" },
  { name: "Black Widow", playlistId: "PLeZObnb91fKhclJrIj-JWuUYYpYhVx9Np" },
  { name: "Chris Cards", playlistId: "PLOrS4jKwbHb6A3D4BlKuCTx0GRRxTaQS0" },
];

export const HomeCreators = () => (
  <section>
    <SixSectionHeading
      title="Creadores"
      description="Jugadores, streamers y maestros del contenido: mira cómo juegan, enseñan y hacen historia."
    />
    <div className="grid gap-4 md:grid-cols-3">
      {creators.map((creator) => (
        <YoutubeList
          key={creator.playlistId}
          name={creator.name}
          playlistId={creator.playlistId}
        />
      ))}
    </div>
  </section>
);
