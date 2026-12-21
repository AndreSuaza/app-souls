interface Props {
  text: string;
}

// Pinta la primera palabra del título en el color de marca y el resto en el
// color del texto. Un título de una sola palabra va en el color del texto,
// igual que los títulos del inicio: todo en color pierde contraste con el fondo.
export const SixTitleText = ({ text }: Props) => {
  const [first, ...rest] = text.trim().split(/\s+/);

  if (rest.length === 0) return <>{first}</>;

  return (
    <>
      <span className="text-six-mag">{first}</span>
      {` ${rest.join(" ")}`}
    </>
  );
};
