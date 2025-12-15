"use client";

import { ChangeEvent, ReactNode, useMemo, useState } from "react";
import {
  CLOSURE_RECIPES,
  CombinationAnalysis,
  Filters,
  buildGamesFromClosure,
  formatCombination,
  generateWithFixedNumbers,
  getDefaultFilters,
  parseInputNumbers,
} from "@/lib/lotofacil";

const LOTOFACIL_NUMBERS = Array.from({ length: 25 }, (_, index) => index + 1);

const IDEAL_SUM = 198;

type ClosureStrategy = "closure" | "fixed";

export default function HomePage() {
  const [selectedNumbers, setSelectedNumbers] = useState<number[]>([]);
  const [fixedInput, setFixedInput] = useState("");
  const [excludedInput, setExcludedInput] = useState("");
  const [previousInput, setPreviousInput] = useState("");
  const [filters, setFilters] = useState<Filters>(getDefaultFilters());
  const [closureId, setClosureId] = useState("complete");
  const [strategy, setStrategy] = useState<ClosureStrategy>("closure");
  const [maxGames, setMaxGames] = useState<string>("");
  const [results, setResults] = useState<CombinationAnalysis[]>([]);
  const [loading, setLoading] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const closure = useMemo(
    () => CLOSURE_RECIPES.find((item) => item.id === closureId),
    [closureId],
  );

  const fixedNumbers = useMemo(() => parseInputNumbers(fixedInput), [fixedInput]);
  const excludedNumbers = useMemo(
    () => parseInputNumbers(excludedInput),
    [excludedInput],
  );
  const previousResult = useMemo(
    () => parseInputNumbers(previousInput),
    [previousInput],
  );

  const handleToggleNumber = (number: number) => {
    setSelectedNumbers((current) =>
      current.includes(number)
        ? current.filter((value) => value !== number)
        : [...current, number].sort((a, b) => a - b),
    );
  };

  const handleQuickSelect = (size: number) => {
    const shuffled = [...LOTOFACIL_NUMBERS]
      .sort(() => Math.random() - 0.5)
      .slice(0, size)
      .sort((a, b) => a - b);
    setSelectedNumbers(shuffled);
  };

  const handleBalancedSelect = (size: number) => {
    const even = LOTOFACIL_NUMBERS.filter((n) => n % 2 === 0);
    const odd = LOTOFACIL_NUMBERS.filter((n) => n % 2 !== 0);

    const targetEven = Math.floor(size / 2);
    const targetOdd = size - targetEven;

    const shuffledEven = even.sort(() => Math.random() - 0.5).slice(0, targetEven);
    const shuffledOdd = odd.sort(() => Math.random() - 0.5).slice(0, targetOdd);

    setSelectedNumbers([...shuffledEven, ...shuffledOdd].sort((a, b) => a - b));
  };

  const handleGenerate = () => {
    if (selectedNumbers.length < 15) {
      alert("Selecione pelo menos 15 dezenas para gerar as apostas.");
      return;
    }

    setLoading(true);

    const maxGamesValue = maxGames ? Number.parseInt(maxGames, 10) : undefined;

    const filtersToApply: Filters = {
      ...filters,
      requiredNumbers: fixedNumbers.length ? fixedNumbers : filters.requiredNumbers,
      excludedNumbers: excludedNumbers.length
        ? excludedNumbers
        : filters.excludedNumbers,
      previousResult: previousResult.length
        ? previousResult
        : filters.previousResult,
    };

    let generated: CombinationAnalysis[] = [];

    if (strategy === "fixed" && fixedNumbers.length) {
      generated = generateWithFixedNumbers(
        selectedNumbers,
        fixedNumbers,
        15,
        {
          filters: filtersToApply,
          maxGames: maxGamesValue,
        },
      );
    } else {
      generated = buildGamesFromClosure(selectedNumbers, closureId, {
        filters: filtersToApply,
        maxGames: maxGamesValue,
      });
    }

    const ranked = generated.sort((a, b) => {
      const diffA = Math.abs(a.sum - IDEAL_SUM);
      const diffB = Math.abs(b.sum - IDEAL_SUM);
      if (diffA === diffB) {
        return b.primeCount - a.primeCount;
      }
      return diffA - diffB;
    });

    setResults(ranked);
    setLoading(false);
  };

  const handleCopy = async () => {
    const spreadsheetFormat = results
      .map(
        (analysis, index) =>
          `${index + 1};${analysis.combination.join(",")};${analysis.sum};${analysis.evenCount};${analysis.primeCount}`,
      )
      .join("\n");

    try {
      await navigator.clipboard.writeText(spreadsheetFormat);
      alert("Lista copiada para a área de transferência.");
    } catch (error) {
      console.error(error);
      alert("Não foi possível copiar. Copie manualmente abaixo.");
    }
  };

  const handleResetFilters = () => {
    setFilters(getDefaultFilters());
    setFixedInput("");
    setExcludedInput("");
    setPreviousInput("");
  };

  const totalPossible = useMemo(() => {
    if (!closure) return 0;
    const size = closure.flexibleBase
      ? selectedNumbers.length
      : Math.min(selectedNumbers.length, closure.baseSize);
    const n = size;
    const k = 15;
    if (n < k) return 0;
    return combinationCount(n, k);
  }, [closure, selectedNumbers.length]);

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-900 py-10 text-white">
      <main className="mx-auto flex max-w-6xl flex-col gap-8 rounded-3xl border border-white/5 bg-zinc-950/70 p-6 shadow-2xl shadow-emerald-500/5 backdrop-blur">
        <header className="flex flex-col gap-2">
          <span className="text-sm uppercase tracking-[0.35em] text-emerald-300">
            Inteligência de Apostas
          </span>
          <h1 className="text-3xl font-semibold md:text-4xl">
            Central Avançada de Fechamentos da Lotofácil
          </h1>
          <p className="max-w-3xl text-sm text-zinc-300 md:text-base">
            Monte desdobramentos completos, reduza combinações com fechamentos
            estratégicos e aplique filtros estatísticos robustos para refinar suas
            apostas. Tudo em uma interface única pensada para jogadores
            profissionais.
          </p>
        </header>

        <section className="grid gap-6 rounded-2xl border border-white/5 bg-zinc-900/40 p-6 md:grid-cols-[2fr,3fr]">
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-emerald-300">
                1. Selecione suas dezenas-base
              </h2>
              <span className="rounded-full border border-emerald-400/40 px-3 py-1 text-sm text-emerald-200">
                {selectedNumbers.length} selecionadas
              </span>
            </div>
            <NumberBoard
              selectedNumbers={selectedNumbers}
              onToggle={handleToggleNumber}
            />
            <div className="flex flex-wrap gap-2">
              {[15, 16, 17, 18, 19, 20].map((size) => (
                <button
                  key={size}
                  onClick={() => handleQuickSelect(size)}
                  className="rounded-full border border-zinc-700 bg-zinc-900/60 px-4 py-2 text-xs uppercase tracking-widest text-zinc-200 transition hover:border-emerald-400/60 hover:text-emerald-200"
                >
                  Aleatória {size}
                </button>
              ))}
              <button
                onClick={() => handleBalancedSelect(18)}
                className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-xs uppercase tracking-widest text-emerald-200 transition hover:border-emerald-400 hover:bg-emerald-500/20"
              >
                Equilibrada 18
              </button>
              <button
                onClick={() => setSelectedNumbers([])}
                className="rounded-full border border-transparent bg-zinc-800/60 px-4 py-2 text-xs uppercase tracking-widest text-zinc-200 transition hover:bg-zinc-700"
              >
                Limpar
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <h2 className="text-lg font-semibold text-emerald-300">
              2. Estratégia de fechamento
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex cursor-pointer flex-col gap-1 rounded-xl border border-white/10 bg-zinc-900/40 p-4 transition hover:border-emerald-400/30">
                <span className="text-xs uppercase tracking-[0.25em] text-zinc-400">
                  Fechamentos
                </span>
                <span className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
                  <input
                    type="radio"
                    name="strategy"
                    value="closure"
                    checked={strategy === "closure"}
                    onChange={() => setStrategy("closure")}
                    className="h-4 w-4"
                  />
                  Completo / Reduzido
                </span>
                <span className="text-xs text-zinc-400">
                  Utilize receitas com cobertura calculada para 15 dezenas.
                </span>
              </label>
              <label className="flex cursor-pointer flex-col gap-1 rounded-xl border border-white/10 bg-zinc-900/40 p-4 transition hover:border-emerald-400/30">
                <span className="text-xs uppercase tracking-[0.25em] text-zinc-400">
                  Desdobramentos
                </span>
                <span className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
                  <input
                    type="radio"
                    name="strategy"
                    value="fixed"
                    checked={strategy === "fixed"}
                    onChange={() => setStrategy("fixed")}
                    className="h-4 w-4"
                  />
                  Com dezenas fixas
                </span>
                <span className="text-xs text-zinc-400">
                  Garanta dezenas preferidas e complete com a melhor malha.
                </span>
              </label>
            </div>

            {strategy === "closure" ? (
              <ClosureSelector
                closureId={closureId}
                onChange={setClosureId}
                selectedCount={selectedNumbers.length}
              />
            ) : (
              <FixedNumbersPanel
                fixedInput={fixedInput}
                onFixedInput={setFixedInput}
                selectedNumbers={selectedNumbers}
              />
            )}

            <div className="grid gap-3 md:grid-cols-2">
              <Field
                label="Máximo de jogos (opcional)"
                description="Limita a quantidade de apostas geradas."
              >
                <input
                  value={maxGames}
                  onChange={(event) => setMaxGames(event.target.value)}
                  type="number"
                  min={1}
                  placeholder="ex: 120"
                  className="w-full rounded-lg border border-white/10 bg-zinc-950/60 px-3 py-2 text-sm text-white outline-none transition focus:border-emerald-400/60"
                />
              </Field>

              <Field
                label="Excluir dezenas"
                description="Informe dezenas para descartar (ex: 2,5,11)."
              >
                <input
                  value={excludedInput}
                  onChange={(event) => setExcludedInput(event.target.value)}
                  placeholder="ex: 2,5,11"
                  className="w-full rounded-lg border border-white/10 bg-zinc-950/60 px-3 py-2 text-sm text-white outline-none transition focus:border-emerald-400/60"
                />
              </Field>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <Field
                label="Concurso anterior"
                description="Use como referência para filtros de repetição."
              >
                <input
                  value={previousInput}
                  onChange={(event) => setPreviousInput(event.target.value)}
                  placeholder="ex: 02 05 07 ..."
                  className="w-full rounded-lg border border-white/10 bg-zinc-950/60 px-3 py-2 text-sm text-white outline-none transition focus:border-emerald-400/60"
                />
              </Field>
              <div className="flex items-end justify-end gap-2">
                <button
                  onClick={() => setShowAdvanced((value) => !value)}
                  className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-xs font-semibold uppercase tracking-widest text-emerald-100 transition hover:border-emerald-400 hover:bg-emerald-400/20"
                >
                  {showAdvanced ? "Ocultar filtros" : "Filtros avançados"}
                </button>
                <button
                  onClick={handleResetFilters}
                  className="rounded-lg border border-transparent bg-zinc-800/70 px-4 py-2 text-xs font-semibold uppercase tracking-widest text-zinc-100 transition hover:bg-zinc-700/80"
                >
                  Resetar parâmetros
                </button>
              </div>
            </div>
          </div>
        </section>

        {showAdvanced && (
          <AdvancedFiltersPanel
            filters={filters}
            onChange={setFilters}
            previousResultActive={previousResult.length > 0}
          />
        )}

        <section className="grid gap-4 rounded-2xl border border-white/5 bg-zinc-900/40 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold text-emerald-300">
                3. Resultado dos desdobramentos
              </h2>
              <p className="text-xs text-zinc-400">
                Combinações possíveis com base nas regras aplicadas.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-zinc-300">
              <div className="rounded-lg border border-white/10 bg-zinc-900/50 px-3 py-2">
                <span className="block text-[0.65rem] uppercase tracking-[0.3em] text-zinc-500">
                  Total teórico
                </span>
                <span className="text-sm font-semibold text-white">
                  {totalPossible.toLocaleString("pt-BR")} jogos
                </span>
              </div>
              <div className="rounded-lg border border-white/10 bg-zinc-900/50 px-3 py-2">
                <span className="block text-[0.65rem] uppercase tracking-[0.3em] text-zinc-500">
                  Gerados
                </span>
                <span className="text-sm font-semibold text-emerald-200">
                  {results.length.toLocaleString("pt-BR")} jogos
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handleGenerate}
              disabled={loading}
              className="flex items-center gap-2 rounded-xl border border-emerald-400/60 bg-emerald-500/20 px-6 py-3 text-sm font-semibold uppercase tracking-[0.3em] text-emerald-100 transition hover:border-emerald-300 hover:bg-emerald-500/30 disabled:cursor-not-allowed disabled:border-zinc-700 disabled:bg-zinc-800/60 disabled:text-zinc-500"
            >
              {loading ? "Processando..." : "Gerar jogos"}
            </button>
            <button
              onClick={handleCopy}
              disabled={!results.length}
              className="rounded-xl border border-zinc-700 bg-zinc-900/50 px-5 py-3 text-xs font-semibold uppercase tracking-[0.3em] text-zinc-300 transition hover:border-emerald-400/40 hover:text-emerald-200 disabled:cursor-not-allowed disabled:border-zinc-800 disabled:text-zinc-600"
            >
              Copiar lista
            </button>
          </div>

          <ResultsTable results={results} />
        </section>
      </main>
    </div>
  );
}

interface NumberBoardProps {
  selectedNumbers: number[];
  onToggle: (number: number) => void;
}

function NumberBoard({ selectedNumbers, onToggle }: NumberBoardProps) {
  return (
    <div className="grid grid-cols-5 gap-2 rounded-2xl border border-white/10 bg-zinc-950/50 p-3">
      {LOTOFACIL_NUMBERS.map((number) => {
        const selected = selectedNumbers.includes(number);
        return (
          <button
            type="button"
            key={number}
            onClick={() => onToggle(number)}
            className={`flex h-12 items-center justify-center rounded-xl border text-sm font-semibold transition ${
              selected
                ? "border-emerald-400/80 bg-emerald-500/20 text-emerald-100 shadow-inner shadow-emerald-500/30"
                : "border-white/10 bg-zinc-900/40 text-zinc-300 hover:border-emerald-400/30 hover:text-emerald-100"
            }`}
          >
            {number.toString().padStart(2, "0")}
          </button>
        );
      })}
    </div>
  );
}

interface FieldProps {
  label: string;
  description?: string;
  children: ReactNode;
}

function Field({ label, description, children }: FieldProps) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs font-semibold uppercase tracking-[0.3em] text-zinc-400">
        {label}
      </span>
      {description ? (
        <span className="text-xs text-zinc-500">{description}</span>
      ) : null}
      {children}
    </label>
  );
}

interface ClosureSelectorProps {
  closureId: string;
  onChange: (value: string) => void;
  selectedCount: number;
}

function ClosureSelector({
  closureId,
  onChange,
  selectedCount,
}: ClosureSelectorProps) {
  return (
    <div className="flex flex-col gap-2">
      {CLOSURE_RECIPES.map((closure) => {
        const isActive = closureId === closure.id;
        const recommended = closure.flexibleBase
          ? selectedCount >= 15
          : closure.baseSize === selectedCount;
        const requiresMore = closure.flexibleBase
          ? selectedCount < 15
          : selectedCount < closure.baseSize;
        const overLimit = !closure.flexibleBase && selectedCount > closure.baseSize;
        const warning = requiresMore
          ? closure.id === "complete"
            ? "Selecione 15 dezenas para o fechamento completo."
            : `Selecione ao menos ${closure.baseSize} dezenas.`
          : overLimit
            ? `Serão usadas as primeiras ${closure.baseSize} dezenas.`
            : "";

        return (
          <button
            type="button"
            key={closure.id}
            onClick={() => onChange(closure.id)}
            className={`flex flex-col gap-2 rounded-xl border px-4 py-3 text-left transition ${
              isActive
                ? "border-emerald-400/80 bg-emerald-500/20 text-emerald-100 shadow-inner shadow-emerald-500/30"
                : "border-white/10 bg-zinc-900/40 text-zinc-200 hover:border-emerald-400/40"
            }`}
          >
              <div className="flex items-center justify-between gap-3">
                <div className="flex flex-col">
                  <span className="text-sm font-semibold">{closure.name}</span>
                  <span className="text-xs text-zinc-400">
                    {closure.description}
                  </span>
                </div>
              <span className="rounded-full border border-white/10 px-3 py-1 text-[0.65rem] uppercase tracking-[0.3em] text-zinc-300">
                {closure.flexibleBase ? "15-25" : `${closure.baseSize}/15`}
              </span>
              </div>
              <div className="flex items-center gap-2">
              {closure.targetGames ? (
                <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 text-[0.65rem] uppercase tracking-[0.3em] text-emerald-100">
                  {closure.targetGames} jogos
                </span>
              ) : (
                <span className="rounded-md border border-zinc-600 bg-zinc-800/60 px-2 py-1 text-[0.65rem] uppercase tracking-[0.3em] text-zinc-300">
                  Completo
                </span>
              )}
              {recommended ? (
                <span className="rounded-md border border-emerald-400/50 bg-emerald-500/10 px-2 py-1 text-[0.6rem] uppercase tracking-[0.3em] text-emerald-200">
                  Ideal
                </span>
              ) : null}
              {warning ? (
                <span className="text-[0.6rem] text-amber-300">{warning}</span>
              ) : null}
            </div>
          </button>
        );
      })}
    </div>
  );
}

interface FixedNumbersPanelProps {
  fixedInput: string;
  onFixedInput: (value: string) => void;
  selectedNumbers: number[];
}

function FixedNumbersPanel({
  fixedInput,
  onFixedInput,
  selectedNumbers,
}: FixedNumbersPanelProps) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-white/10 bg-zinc-900/40 p-4">
      <span className="text-xs uppercase tracking-[0.3em] text-zinc-400">
        Desdobramento com dezenas obrigatórias
      </span>
      <p className="text-xs text-zinc-300">
        Informe de 1 a 10 dezenas fixas. Elas estarão presentes em todas as
        combinações. Utilize essa estratégia para garantir dezenas de confiança e
        reduzir o número de jogos necessários.
      </p>
      <input
        value={fixedInput}
        onChange={(event) => onFixedInput(event.target.value)}
        placeholder="ex: 01,03,07"
        className="w-full rounded-lg border border-white/10 bg-zinc-950/60 px-3 py-2 text-sm text-white outline-none transition focus:border-emerald-400/60"
      />
      <span className="text-[0.65rem] text-zinc-400">
        Atualmente você selecionou {selectedNumbers.length} dezenas base.
        Recomenda-se manter pelo menos 15 dezenas ao aplicar fixas.
      </span>
    </div>
  );
}

interface AdvancedFiltersPanelProps {
  filters: Filters;
  onChange: (value: Filters) => void;
  previousResultActive: boolean;
}

function AdvancedFiltersPanel({
  filters,
  onChange,
  previousResultActive,
}: AdvancedFiltersPanelProps) {
  const handleFilterChange = <Key extends keyof Filters>(
    key: Key,
    value: Filters[Key],
  ) => {
    onChange({ ...filters, [key]: value });
  };

  const handleGroupConstraintChange = (
    type: "lineConstraints" | "columnConstraints" | "quadrantConstraints",
    index: number,
    field: "min" | "max",
    value: number,
  ) => {
    const current = filters[type] ?? [];
    const next = [...current];
    next[index] = { min: next[index]?.min ?? 0, max: next[index]?.max ?? 15 };
    next[index][field] = value;
    onChange({ ...filters, [type]: next });
  };

  return (
    <section className="flex flex-col gap-6 rounded-2xl border border-white/5 bg-zinc-900/50 p-6">
      <header className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold text-emerald-300">
          Filtros avançados de refinamento
        </h2>
        <p className="text-xs text-zinc-400">
          Ajuste paridade, distribuição e recorrência para cumprir estratégias
          estatísticas profissionais.
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-3">
        <NumericFilter
          label="Pares mínimos"
          value={filters.minEven ?? ""}
          onChange={(value) => handleFilterChange("minEven", value)}
          min={0}
          max={15}
        />
        <NumericFilter
          label="Pares máximos"
          value={filters.maxEven ?? ""}
          onChange={(value) => handleFilterChange("maxEven", value)}
          min={0}
          max={15}
        />
        <NumericFilter
          label="Primos mínimos"
          value={filters.minPrime ?? ""}
          onChange={(value) => handleFilterChange("minPrime", value)}
          min={0}
          max={15}
        />
        <NumericFilter
          label="Primos máximos"
          value={filters.maxPrime ?? ""}
          onChange={(value) => handleFilterChange("maxPrime", value)}
          min={0}
          max={15}
        />
        <NumericFilter
          label="Somatória mínima"
          value={filters.minSum ?? ""}
          onChange={(value) => handleFilterChange("minSum", value)}
          min={120}
          max={260}
        />
        <NumericFilter
          label="Somatória máxima"
          value={filters.maxSum ?? ""}
          onChange={(value) => handleFilterChange("maxSum", value)}
          min={120}
          max={260}
        />
        <NumericFilter
          label="Dezenas altas mín."
          value={filters.minHigh ?? ""}
          onChange={(value) => handleFilterChange("minHigh", value)}
          min={0}
          max={15}
        />
        <NumericFilter
          label="Dezenas altas máx."
          value={filters.maxHigh ?? ""}
          onChange={(value) => handleFilterChange("maxHigh", value)}
          min={0}
          max={15}
        />
        <NumericFilter
          label="Sequência máxima"
          value={filters.maxConsecutive ?? ""}
          onChange={(value) => handleFilterChange("maxConsecutive", value)}
          min={2}
          max={15}
        />
        {previousResultActive ? (
          <>
            <NumericFilter
              label="Repetições mín. com concurso"
              value={filters.minRepeatedFromPrevious ?? ""}
              onChange={(value) =>
                handleFilterChange("minRepeatedFromPrevious", value)
              }
              min={0}
              max={15}
            />
            <NumericFilter
              label="Repetições máx. com concurso"
              value={filters.maxRepeatedFromPrevious ?? ""}
              onChange={(value) =>
                handleFilterChange("maxRepeatedFromPrevious", value)
              }
              min={0}
              max={15}
            />
          </>
        ) : null}
      </div>

      <GroupGrid
        title="Distribuição por linhas"
        items={["1ª", "2ª", "3ª", "4ª", "5ª"]}
        constraints={filters.lineConstraints}
        onChange={(index, field, value) =>
          handleGroupConstraintChange("lineConstraints", index, field, value)
        }
      />

      <GroupGrid
        title="Distribuição por colunas"
        items={["1ª", "2ª", "3ª", "4ª", "5ª"]}
        constraints={filters.columnConstraints}
        onChange={(index, field, value) =>
          handleGroupConstraintChange("columnConstraints", index, field, value)
        }
      />

      <GroupGrid
        title="Controle por quadrantes"
        items={["Q1", "Q2", "Q3", "Q4"]}
        constraints={filters.quadrantConstraints}
        onChange={(index, field, value) =>
          handleGroupConstraintChange("quadrantConstraints", index, field, value)
        }
      />
    </section>
  );
}

interface NumericFilterProps {
  label: string;
  value: number | "";
  onChange: (value: number | undefined) => void;
  min: number;
  max: number;
}

function NumericFilter({
  label,
  value,
  onChange,
  min,
  max,
}: NumericFilterProps) {
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const next = event.target.value;
    if (next === "") {
      onChange(undefined);
      return;
    }
    const numeric = Number.parseInt(next, 10);
    if (Number.isNaN(numeric)) {
      return;
    }
    onChange(Math.min(Math.max(numeric, min), max));
  };

  return (
    <label className="flex flex-col gap-1 rounded-lg border border-white/5 bg-zinc-950/40 p-3">
      <span className="text-[0.65rem] uppercase tracking-[0.3em] text-zinc-400">
        {label}
      </span>
      <input
        type="number"
        min={min}
        max={max}
        value={value}
        onChange={handleChange}
        className="w-full rounded-md border border-white/10 bg-zinc-900/70 px-3 py-2 text-sm text-white outline-none transition focus:border-emerald-400/60"
      />
    </label>
  );
}

interface GroupGridProps {
  title: string;
  items: string[];
  constraints?: { min: number; max: number }[];
  onChange: (index: number, field: "min" | "max", value: number) => void;
}

function GroupGrid({ title, items, constraints, onChange }: GroupGridProps) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-semibold text-emerald-200">{title}</span>
      <div className="grid gap-2 md:grid-cols-4 lg:grid-cols-5">
        {items.map((label, index) => {
          const constraint = constraints?.[index];
          return (
            <div
              key={label}
              className="flex flex-col gap-2 rounded-lg border border-white/5 bg-zinc-950/40 p-3"
            >
              <span className="text-xs uppercase tracking-[0.3em] text-zinc-400">
                {label}
              </span>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={0}
                  max={15}
                  value={constraint?.min ?? ""}
                  onChange={(event) =>
                    onChange(index, "min", Number.parseInt(event.target.value || "0", 10))
                  }
                  placeholder="Min"
                  className="w-full rounded-md border border-white/10 bg-zinc-900/60 px-2 py-1 text-sm text-white outline-none transition focus:border-emerald-400/60"
                />
                <input
                  type="number"
                  min={0}
                  max={15}
                  value={constraint?.max ?? ""}
                  onChange={(event) =>
                    onChange(index, "max", Number.parseInt(event.target.value || "0", 10))
                  }
                  placeholder="Max"
                  className="w-full rounded-md border border-white/10 bg-zinc-900/60 px-2 py-1 text-sm text-white outline-none transition focus:border-emerald-400/60"
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface ResultsTableProps {
  results: CombinationAnalysis[];
}

function ResultsTable({ results }: ResultsTableProps) {
  if (!results.length) {
    return (
      <div className="rounded-2xl border border-dashed border-emerald-500/30 bg-emerald-500/5 p-8 text-center text-sm text-emerald-200">
        Gere suas apostas e visualize a tabela detalhada com análise estatística
        de cada combinação.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="max-h-[480px] overflow-auto rounded-2xl border border-white/5">
        <table className="min-w-full divide-y divide-white/5">
          <thead className="sticky top-0 bg-zinc-950/90 backdrop-blur">
            <tr className="text-[0.65rem] uppercase tracking-[0.3em] text-zinc-400">
              <th className="px-3 py-3 text-left">#</th>
              <th className="px-3 py-3 text-left">Jogo</th>
              <th className="px-3 py-3 text-left">Soma</th>
              <th className="px-3 py-3 text-left">Pares</th>
              <th className="px-3 py-3 text-left">Primos</th>
              <th className="px-3 py-3 text-left">Altas</th>
              <th className="px-3 py-3 text-left">Sequências</th>
              <th className="px-3 py-3 text-left">Repetições</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5 text-sm">
            {results.map((analysis, index) => (
              <tr key={analysis.combination.join("-")} className="text-zinc-200">
                <td className="px-3 py-3 text-xs text-zinc-500">
                  {(index + 1).toString().padStart(3, "0")}
                </td>
                <td className="px-3 py-3 font-mono text-xs text-emerald-100">
                  {analysis.combination.map((n) => n.toString().padStart(2, "0")).join(" ")}
                </td>
                <td className="px-3 py-3">{analysis.sum}</td>
                <td className="px-3 py-3">{analysis.evenCount}</td>
                <td className="px-3 py-3">{analysis.primeCount}</td>
                <td className="px-3 py-3">{analysis.highCount}</td>
                <td className="px-3 py-3">
                  {analysis.consecutiveGroups.length
                    ? analysis.consecutiveGroups.join(" / ")
                    : "—"}
                </td>
                <td className="px-3 py-3">
                  {analysis.repeatedFromPrevious ?? "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="rounded-xl border border-white/10 bg-zinc-950/60 p-4 text-xs text-zinc-300">
        <p className="font-semibold text-emerald-200">Exportação rápida</p>
        <p className="mt-1 whitespace-pre-wrap font-mono text-[0.7rem] leading-relaxed text-zinc-400">
          {results.map((analysis) => formatCombination(analysis)).join("\n")}
        </p>
      </div>
    </div>
  );
}

function combinationCount(n: number, k: number): number {
  if (k > n) return 0;
  let result = 1;
  for (let i = 1; i <= k; i += 1) {
    result = (result * (n - i + 1)) / i;
  }
  return Math.round(result);
}
