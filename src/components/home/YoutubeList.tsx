interface YouTubePlaylistProps {
  name: string;
  playlistId: string;
}

export const YoutubeList = ({ name, playlistId }: YouTubePlaylistProps) => {
  const embedUrl = `https://www.youtube.com/embed/videoseries?list=${playlistId}`;

  return (
    <figure>
      {/* loading="lazy": el reproductor de YouTube pesa mucho y está lejos del primer pantallazo. */}
      <iframe
        src={embedUrl}
        title={`Lista de videos de ${name}`}
        loading="lazy"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        className="aspect-video w-full rounded-2xl bg-six-night shadow-six-soft"
      />
      <figcaption className="mt-3 text-xl font-bold tracking-tight">
        {name}
      </figcaption>
    </figure>
  );
};
