import { useEffect, useState } from "react";
import type { Animal } from "../models/Animal";

interface Props {
  animal: Animal;
  size?: number;
}

function obterEmoji(especie?: string) {
  switch (especie?.toLowerCase()) {
    case "bovino":
      return "🐄";

    case "equino":
      return "🐎";

    case "suíno":
      return "🐖";

    case "ovino":
      return "🐑";

    case "caprino":
      return "🐐";

    case "ave":
      return "🐔";

    case "coelho":
      return "🐇";

    default:
      return "🐾";
  }
}

export default function AnimalAvatar({
  animal,
  size = 48,
}: Props) {
  const [fotoUrl, setFotoUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!(animal.foto instanceof Blob)) {
      setFotoUrl(null);
      return;
    }

    const url = URL.createObjectURL(animal.foto);
    setFotoUrl(url);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [animal.foto]);

  if (fotoUrl) {
    return (
      <img
        src={fotoUrl}
        alt={animal.identificacao}
        style={{
          width: size,
          height: size,
          borderRadius: "50%",
          objectFit: "cover",
        }}
      />
    );
  }

  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#eef6f1",
        fontSize: size * 0.45,
      }}
    >
      {obterEmoji(animal.especie)}
    </div>
  );
}