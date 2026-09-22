import { useNavigate } from "react-router-dom";

interface EmDesenvolvimentoProps {
  titulo?: string;
}

// Página usada tanto para telas de navegação ainda não implementadas
// (Relatórios, Configurações) quanto como fallback para rotas inexistentes,
// para nunca deixar o usuário numa tela em branco.
export default function EmDesenvolvimento({
  titulo = "Página não encontrada",
}: EmDesenvolvimentoProps) {
  const navigate = useNavigate();

  return (
    <div className="page" style={{ textAlign: "center", padding: "4rem 1rem" }}>
      <h1>{titulo}</h1>
      <p>Esta funcionalidade ainda está em desenvolvimento.</p>
      <button className="add-button" onClick={() => navigate("/")}>
        ← Voltar ao Dashboard
      </button>
    </div>
  );
}
