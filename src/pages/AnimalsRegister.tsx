import {
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from "react";

import {
  useLocation,
  useNavigate,
} from "react-router-dom";

import { useLiveQuery } from "dexie-react-hooks";

import { db } from "../database/db";
import { animalService } from "../services/animalService";
import { ESPECIES } from "../utils/especies";

import type {
  AptidaoAnimal,
  CategoriaAnimal,
  SituacaoLactacao,
} from "../models/Animal";

import "../styles/animalsRegister.css";

/* =========================================================
   TIPOS E AUXILIARES
   ========================================================= */

interface State {
  maeId?: number;
  dataNascimento?: string;
}

function base64ToBlob(base64: string): Blob {
  const byteString = atob(base64.split(",")[1]);
  const mimeString = base64.split(",")[0].split(":")[1].split(";")[0];

  const ab = new ArrayBuffer(byteString.length);
  const ia = new Uint8Array(ab);

  for (let i = 0; i < byteString.length; i++) {
    ia[i] = byteString.charCodeAt(i);
  }

  return new Blob([ab], { type: mimeString });
}

/* =========================================================
   CADASTRO DE ANIMAL
   ========================================================= */

export default function AnimalsRegister() {
  const navigate = useNavigate();

  const location = useLocation();

  const state = (
    location.state || {}
  ) as State;

  /* =======================================================
     MÃE SELECIONADA
     ======================================================= */

  const mae = useLiveQuery(
    () =>
      state.maeId
        ? db.animals.get(state.maeId)
        : undefined,
    [state.maeId]
  );

  /* =======================================================
     ANIMAIS PARA GENEALOGIA
     ======================================================= */

  const parentes = useLiveQuery(
    () => db.animals.toArray(),
    [],
    []
  );

  /* =======================================================
     ESTADOS
     ======================================================= */

  const [erro, setErro] = useState("");

  const [fotoPreview, setFotoPreview] = useState("");

  /* =======================================================
     FORMULÁRIO
     ======================================================= */

  const [form, setForm] = useState({
    identificacao: "",

    especie: "Bovino",

    raca: "",

    sexo: "",

    aptidao: "Leite" as AptidaoAnimal,

    categoria: "Bezerro(a)" as CategoriaAnimal,

    dataNascimento:
      state.dataNascimento || "",

    peso: "",

    origem: "",

    localizacao: "",

    maeId:
      state.maeId
        ? String(state.maeId)
        : "",

    paiId: "",

    observacoes: "",

    foto: "",

    situacaoGestacional:
      "Não gestante" as const,

    situacaoLactacao:
      "Não se aplica" as SituacaoLactacao,
  });

  /* =======================================================
     VERIFICA ESPÉCIE E SEXO
     ======================================================= */

  const ehBovino =
    form.especie
      .trim()
      .toLocaleLowerCase("pt-BR") === "bovino";

  const ehBovinoFemea =
    ehBovino && form.sexo === "Fêmea";

  const precisaControleLactacao =
    ehBovinoFemea &&
    (
      form.aptidao === "Leite" ||
      form.aptidao === "Dupla Aptidão"
    );

  /* =======================================================
     CATEGORIAS FILTRADAS POR SEXO (BOVINOS)
     ======================================================= */

  const categoriasDisponiveis = useMemo(() => {
    if (form.sexo === "Macho") {
      return [
        {
          label: "Bezerro",
          value: "Bezerro(a)",
        },
        {
          label: "Garrote / Novilho",
          value: "Novilho(a)",
        },
        {
          label: "Touro / Reprodutor",
          value: "Touro/Garrote",
        },
      ];
    }

    if (form.sexo === "Fêmea") {
      return [
        {
          label: "Bezerra",
          value: "Bezerro(a)",
        },
        {
          label: "Novilha",
          value: "Novilho(a)",
        },
        {
          label: "Vaca / Matriz",
          value: "Vaca/Matriz",
        },
      ];
    }

    return [
      {
        label: "Bezerro(a)",
        value: "Bezerro(a)",
      },
      {
        label: "Novilho(a)",
        value: "Novilho(a)",
      },
      {
        label: "Vaca / Matriz",
        value: "Vaca/Matriz",
      },
      {
        label: "Touro / Garrote",
        value: "Touro/Garrote",
      },
    ];
  }, [form.sexo]);

  /* =======================================================
     PAIS DISPONÍVEIS PARA A ESPÉCIE ATUAL
     ======================================================= */

  const maesDisponiveis = useMemo(() => {
    return parentes.filter(
      (animal) =>
        animal.sexo === "Fêmea" &&
        animal.especie === form.especie
    );
  }, [parentes, form.especie]);

  const paisDisponiveis = useMemo(() => {
    return parentes.filter(
      (animal) =>
        animal.sexo === "Macho" &&
        animal.especie === form.especie
    );
  }, [parentes, form.especie]);

  /* =======================================================
     PREENCHIMENTO AUTOMÁTICO QUANDO HÁ MÃE
     ======================================================= */

  useEffect(() => {
    if (!mae) {
      return;
    }

    setForm((atual) => ({
      ...atual,

      especie: mae.especie,

      raca:
        mae.raca ?? "",

      aptidao:
        mae.aptidao ?? "Leite",

      observacoes:
        `Filhote de ${mae.identificacao}.`,
    }));
  }, [mae]);

  /* =======================================================
     LIMPA PAIS INVÁLIDOS QUANDO A LISTA MUDA
     ======================================================= */

  useEffect(() => {
    setForm((atual) => {
      const maeSelecionada = atual.maeId
        ? parentes.find(
            (animal) =>
              animal.id === Number(atual.maeId)
          )
        : undefined;

      const paiSelecionado = atual.paiId
        ? parentes.find(
            (animal) =>
              animal.id === Number(atual.paiId)
          )
        : undefined;

      const maeValida =
        maeSelecionada &&
        maeSelecionada.sexo === "Fêmea" &&
        maeSelecionada.especie === atual.especie;

      const paiValido =
        paiSelecionado &&
        paiSelecionado.sexo === "Macho" &&
        paiSelecionado.especie === atual.especie;

      if (
        (atual.maeId && !maeValida) ||
        (atual.paiId && !paiValido)
      ) {
        return {
          ...atual,
          maeId: maeValida
            ? atual.maeId
            : "",
          paiId: paiValido
            ? atual.paiId
            : "",
        };
      }

      return atual;
    });
  }, [parentes]);

  /* =======================================================
     ALTERAR CAMPO
     ======================================================= */

  function alterarCampo(
    campo: string,
    valor: string
  ) {
    setForm((atual) => ({
      ...atual,
      [campo]: valor,
    }));
  }

  /* =======================================================
     ALTERAR APTIDÃO
     ======================================================= */

  function alterarAptidao(
    valor: AptidaoAnimal
  ) {
    setForm((atual) => {
      const ehCorte = valor === "Corte";

      return {
        ...atual,

        aptidao: valor,

        situacaoLactacao:
          ehCorte
            ? "Não se aplica"
            : atual.situacaoLactacao,
      };
    });
  }

  /* =======================================================
     ALTERAR ESPÉCIE
     ======================================================= */

  function alterarEspecie(
    valor: string
  ) {
    const bovino =
      valor
        .trim()
        .toLocaleLowerCase("pt-BR") ===
      "bovino";

    setForm((atual) => {
      const maeAtual = atual.maeId
        ? parentes.find(
            (animal) =>
              animal.id === Number(atual.maeId)
          )
        : undefined;

      const paiAtual = atual.paiId
        ? parentes.find(
            (animal) =>
              animal.id === Number(atual.paiId)
          )
        : undefined;

      const maeContinuaValida =
        maeAtual &&
        maeAtual.sexo === "Fêmea" &&
        maeAtual.especie === valor;

      const paiContinuaValido =
        paiAtual &&
        paiAtual.sexo === "Macho" &&
        paiAtual.especie === valor;

      return {
        ...atual,

        especie: valor,

        maeId: maeContinuaValida
          ? atual.maeId
          : "",

        paiId: paiContinuaValido
          ? atual.paiId
          : "",

        situacaoLactacao:
          bovino &&
          atual.sexo === "Fêmea" &&
          atual.aptidao !== "Corte"
            ? atual.situacaoLactacao
            : "Não se aplica",
      };
    });
  }

  /* =======================================================
     ALTERAR SEXO
     ======================================================= */

  function alterarSexo(
    valor: string
  ) {
    const bovino =
      form.especie
        .trim()
        .toLocaleLowerCase("pt-BR") ===
      "bovino";

    setForm((atual) => {
      let novaCategoria =
        atual.categoria;

      if (
        valor === "Fêmea" &&
        atual.categoria === "Touro/Garrote"
      ) {
        novaCategoria = "Bezerro(a)";
      } else if (
        valor === "Macho" &&
        atual.categoria === "Vaca/Matriz"
      ) {
        novaCategoria = "Bezerro(a)";
      }

      return {
        ...atual,

        sexo: valor,

        categoria: novaCategoria,

        situacaoLactacao:
          bovino &&
          valor === "Fêmea" &&
          atual.aptidao !== "Corte"
            ? atual.situacaoLactacao
            : "Não se aplica",
      };
    });
  }

  /* =======================================================
     SELECIONAR FOTO
     ======================================================= */

  function selecionarFoto(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const arquivo =
      event.target.files?.[0];

    if (!arquivo) {
      return;
    }

    if (
      !arquivo.type.startsWith("image/")
    ) {
      setErro(
        "Selecione um arquivo de imagem válido."
      );
      return;
    }

    const tamanhoMaximo =
      5 * 1024 * 1024;

    if (arquivo.size > tamanhoMaximo) {
      setErro(
        "A foto deve ter no máximo 5 MB."
      );
      return;
    }

    setErro("");

    const reader = new FileReader();

    reader.onload = () => {
      const resultado =
        reader.result as string;

      setFotoPreview(resultado);

      setForm((atual) => ({
        ...atual,
        foto: resultado,
      }));
    };

    reader.readAsDataURL(arquivo);
  }

  /* =======================================================
     REMOVER FOTO
     ======================================================= */

  function removerFoto() {
    setFotoPreview("");

    setForm((atual) => ({
      ...atual,
      foto: "",
    }));
  }

  /* =======================================================
     SALVAR
     ======================================================= */

  async function submit(
    event: FormEvent
  ) {
    event.preventDefault();

    setErro("");

    try {
      if (!form.identificacao.trim()) {
        setErro(
          "Informe a identificação do animal."
        );
        return;
      }

      if (!form.especie) {
        setErro(
          "Informe a espécie do animal."
        );
        return;
      }

      if (
        form.sexo !== "Macho" &&
        form.sexo !== "Fêmea"
      ) {
        setErro(
          "Informe o sexo do animal."
        );
        return;
      }

      if (!form.dataNascimento) {
        setErro(
          "Informe a data de nascimento."
        );
        return;
      }

      if (
        precisaControleLactacao &&
        !form.situacaoLactacao
      ) {
        setErro(
          "Informe a situação de lactação do animal."
        );
        return;
      }

      /* ===================================================
         VALIDAÇÃO DA GENEALOGIA
         =================================================== */

      const maeSelecionada =
        form.maeId
          ? parentes.find(
              (animal) =>
                animal.id ===
                Number(form.maeId)
            )
          : undefined;

      const paiSelecionado =
        form.paiId
          ? parentes.find(
              (animal) =>
                animal.id ===
                Number(form.paiId)
            )
          : undefined;

      if (
        maeSelecionada &&
        (
          maeSelecionada.sexo !== "Fêmea" ||
          maeSelecionada.especie !== form.especie
        )
      ) {
        setErro(
          "A mãe selecionada deve ser uma fêmea da mesma espécie do animal."
        );
        return;
      }

      if (
        paiSelecionado &&
        (
          paiSelecionado.sexo !== "Macho" ||
          paiSelecionado.especie !== form.especie
        )
      ) {
        setErro(
          "O pai selecionado deve ser um macho da mesma espécie do animal."
        );
        return;
      }

      /* ===================================================
         SALVAMENTO
         =================================================== */

      await animalService.criar({
        identificacao:
          form.identificacao.trim(),

        especie:
          form.especie,

        raca:
          form.raca.trim(),

        sexo:
          form.sexo as "Macho" | "Fêmea",

        aptidao:
          ehBovinoFemea
            ? form.aptidao
            : undefined,

        categoria:
          ehBovino
            ? form.categoria
            : undefined,

        dataNascimento:
          form.dataNascimento,

        peso:
          form.peso
            ? Number(form.peso)
            : undefined,

        status:
          "Ativo",

        origem:
          form.origem.trim(),

        localizacao:
          form.localizacao.trim(),

        maeId:
          maeSelecionada
            ? maeSelecionada.id
            : undefined,

        paiId:
          paiSelecionado
            ? paiSelecionado.id
            : undefined,

        observacoes:
          form.observacoes.trim(),

        foto:
          form.foto
            ? base64ToBlob(form.foto)
            : undefined,

        situacaoGestacional:
          "Não gestante",

        situacaoLactacao:
          precisaControleLactacao
            ? form.situacaoLactacao
            : "Não se aplica",
      });

      navigate("/animals");

    } catch (err) {
      setErro(
        err instanceof Error
          ? err.message
          : "Erro ao cadastrar o animal."
      );
    }
  }

  /* =======================================================
     RENDER
     ======================================================= */

  return (
    <main className="page">

      {/* ==================================================
          CABEÇALHO
          ================================================== */}

      <div className="page-header">
        <div>
          <span className="eyebrow">
            Novo registro
          </span>

          <h1>
            Cadastro de animal
          </h1>

          <p>
            Cadastre as informações gerais,
            finalidade zootécnica e genealogia
            do animal.
          </p>
        </div>
      </div>

      {/* ==================================================
          FORMULÁRIO
          ================================================== */}

      <form
        className="form-card"
        onSubmit={submit}
      >

        {erro && (
          <div className="form-error">
            <span>{erro}</span>
          </div>
        )}

        {/* =================================================
            FOTO
            ================================================= */}

        <section className="form-section">
          <h2>Foto</h2>

          <div className="animal-photo-area">
            <div className="animal-photo-preview">

              {fotoPreview ? (
                <img
                  src={fotoPreview}
                  alt="Pré-visualização do animal"
                />
              ) : (
                <div className="animal-photo-empty">
                  <span>📷</span>
                  <strong>Sem foto</strong>
                </div>
              )}

            </div>

            <div className="animal-photo-actions">

              <label
                htmlFor="animal-photo"
                className="animal-photo-button"
              >
                {fotoPreview
                  ? "Alterar foto"
                  : "Escolher foto"}
              </label>

              <input
                id="animal-photo"
                className="animal-photo-input"
                type="file"
                accept="image/*"
                onChange={selecionarFoto}
              />

              {fotoPreview && (
                <button
                  type="button"
                  className="animal-photo-remove"
                  onClick={removerFoto}
                >
                  Remover foto
                </button>
              )}

              <span className="animal-photo-help">
                JPG, PNG ou WEBP • Máximo 5 MB • Opcional
              </span>

            </div>
          </div>
        </section>

        {/* =================================================
            IDENTIFICAÇÃO E FINALIDADE ZOOTÉCNICA
            ================================================= */}

        <section className="form-section">
          <h2>
            Identificação e Finalidade
          </h2>

          <div className="form-grid">

            <Field label="Identificação *">
              <input
                required
                type="text"
                value={form.identificacao}
                placeholder="Ex.: 017"
                onChange={(event) =>
                  alterarCampo(
                    "identificacao",
                    event.target.value
                  )
                }
              />
            </Field>

            <Field label="Espécie *">
              <select
                required
                value={form.especie}
                onChange={(event) =>
                  alterarEspecie(
                    event.target.value
                  )
                }
              >
                <option value="">
                  Selecione
                </option>

                {ESPECIES.map((item) => (
                  <option
                    key={item.nome}
                    value={item.nome}
                  >
                    {item.nome}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Raça">
              <input
                type="text"
                value={form.raca}
                placeholder="Ex.: Holandês / Nelore"
                onChange={(event) =>
                  alterarCampo(
                    "raca",
                    event.target.value
                  )
                }
              />
            </Field>

            <Field label="Sexo *">
              <select
                required
                value={form.sexo}
                onChange={(event) =>
                  alterarSexo(
                    event.target.value
                  )
                }
              >
                <option value="">
                  Selecione
                </option>

                <option value="Macho">
                  Macho
                </option>

                <option value="Fêmea">
                  Fêmea
                </option>
              </select>
            </Field>

            {/* APTIDÃO / FINALIDADE */}
            {ehBovinoFemea && (
              <Field label="Aptidão / Finalidade *">
                <select
                  required
                  value={form.aptidao}
                  onChange={(event) =>
                    alterarAptidao(
                      event.target.value as AptidaoAnimal
                    )
                  }
                >
                  <option value="Leite">
                    Leite
                  </option>

                  <option value="Corte">
                    Corte
                  </option>

                  <option value="Dupla Aptidão">
                    Dupla Aptidão
                  </option>
                </select>
              </Field>
            )}

            {/* CATEGORIA ETÁRIA */}
            {ehBovino && (
              <Field label="Categoria Etária *">
                <select
                  required
                  value={form.categoria}
                  onChange={(event) =>
                    alterarCampo(
                      "categoria",
                      event.target.value
                    )
                  }
                >
                  {categoriasDisponiveis.map(
                    (cat) => (
                      <option
                        key={cat.value}
                        value={cat.value}
                      >
                        {cat.label}
                      </option>
                    )
                  )}
                </select>
              </Field>
            )}

            <Field label="Data de nascimento *">
              <input
                required
                type="date"
                value={form.dataNascimento}
                onChange={(event) =>
                  alterarCampo(
                    "dataNascimento",
                    event.target.value
                  )
                }
              />
            </Field>

            <Field label="Peso inicial (kg)">
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.peso}
                placeholder="Ex.: 420"
                onChange={(event) =>
                  alterarCampo(
                    "peso",
                    event.target.value
                  )
                }
              />
            </Field>

          </div>
        </section>

        {/* =================================================
            CONTROLE REPRODUTIVO E LACTAÇÃO
            ================================================= */}

        {ehBovinoFemea && (
          <section className="form-section">

            <div className="section-title-with-icon">
              <div>
                <h2>
                  Controle reprodutivo e Lactação
                </h2>

                <p>
                  Configure a situação produtiva atual da fêmea.
                </p>
              </div>
            </div>

            <div className="form-grid">

              <Field label="Situação gestacional">
                <select
                  value={form.situacaoGestacional}
                  disabled
                >
                  <option value="Não gestante">
                    Não gestante
                  </option>
                </select>
              </Field>

              <Field label="Situação de lactação *">
                <select
                  required
                  disabled={!precisaControleLactacao}
                  value={form.situacaoLactacao}
                  onChange={(event) =>
                    alterarCampo(
                      "situacaoLactacao",
                      event.target.value
                    )
                  }
                >
                  <option value="Não se aplica">
                    Não se aplica (Novilha/Bezerra/Corte)
                  </option>

                  <option value="Lactante">
                    Lactante
                  </option>

                  <option value="Seca">
                    Seca
                  </option>
                </select>
              </Field>

            </div>

            <div className="form-info">
              <strong>
                Manejo de Lactação
              </strong>

              <span>
                Animais jovens (bezerras e novilhas)
                e fêmeas de corte devem ser mantidos
                como <b>Não se aplica</b>. Ao registrar
                o primeiro parto no sistema, a categoria
                do animal será automaticamente alterada
                para <b>Vaca/Lactante</b>.
              </span>
            </div>

          </section>
        )}

        {/* =================================================
            ORIGEM E GENEALOGIA
            ================================================= */}

        <section className="form-section">

          <h2>
            Origem e genealogia
          </h2>

          <div className="form-grid">

            <Field label="Origem">
              <input
                type="text"
                value={form.origem}
                placeholder="Ex.: Nascimento na propriedade"
                onChange={(event) =>
                  alterarCampo(
                    "origem",
                    event.target.value
                  )
                }
              />
            </Field>

            <Field label="Localização">
              <input
                type="text"
                value={form.localizacao}
                placeholder="Ex.: Pasto 01"
                onChange={(event) =>
                  alterarCampo(
                    "localizacao",
                    event.target.value
                  )
                }
              />
            </Field>

            {/* =================================================
                MÃE — SOMENTE MESMA ESPÉCIE
                ================================================= */}

            <Field label="Mãe">
              <select
                value={form.maeId}
                onChange={(event) =>
                  alterarCampo(
                    "maeId",
                    event.target.value
                  )
                }
              >
                <option value="">
                  Não informada
                </option>

                {maesDisponiveis.map(
                  (animal) => (
                    <option
                      key={animal.id}
                      value={animal.id}
                    >
                      {animal.identificacao}
                    </option>
                  )
                )}
              </select>
            </Field>

            {/* =================================================
                PAI — SOMENTE MESMA ESPÉCIE
                ================================================= */}

            <Field label="Pai">
              <select
                value={form.paiId}
                onChange={(event) =>
                  alterarCampo(
                    "paiId",
                    event.target.value
                  )
                }
              >
                <option value="">
                  Não informado
                </option>

                {paisDisponiveis.map(
                  (animal) => (
                    <option
                      key={animal.id}
                      value={animal.id}
                    >
                      {animal.identificacao}
                    </option>
                  )
                )}
              </select>
            </Field>

          </div>

          <div
            className="field-full"
            style={{ marginTop: "16px" }}
          >
            <Field label="Observações">
              <textarea
                rows={4}
                value={form.observacoes}
                placeholder="Informações adicionais sobre o animal..."
                onChange={(event) =>
                  alterarCampo(
                    "observacoes",
                    event.target.value
                  )
                }
              />
            </Field>
          </div>

        </section>

        {/* =================================================
            AÇÕES
            ================================================= */}

        <div className="form-actions">

          <button
            type="button"
            className="secondary-button"
            onClick={() => navigate(-1)}
          >
            Cancelar
          </button>

          <button
            type="submit"
            className="primary-button"
          >
            Salvar animal
          </button>

        </div>

      </form>

    </main>
  );
}

/* =========================================================
   COMPONENTE FIELD
   ========================================================= */

function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}