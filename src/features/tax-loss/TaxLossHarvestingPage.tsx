import { useEffect, useMemo, useState } from "react";
import type { Holding } from "../../types/koinx";
import { fetchCapitalGains, fetchHoldings } from "../../api/koinx";
import { formatINR, formatNumber, formatSignedINR } from "../../utils/format";
import { applyHoldingsSelection, realised, toBreakdown } from "./logic";
import "./taxLoss.css";

type ApiState<T> =
  | { status: "idle" | "loading" }
  | { status: "error"; message: string }
  | { status: "success"; data: T };

function holdingId(h: Holding, index: number) {
  return `${h.coin}__${h.coinName}__${index}`;
}

function IconInfo(props: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={props.className}>
      <path
        fill="currentColor"
        d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 4a1.25 1.25 0 1 1 0 2.5A1.25 1.25 0 0 1 12 6Zm1.5 13h-3v-1.75h1V11h-1V9.25h3V17.25h1V19Z"
      />
    </svg>
  );
}

function NotesAccordion() {
  const [open, setOpen] = useState(true);
  return (
    <section className="kx-notes" aria-label="Important notes">
      <button
        type="button"
        className="kx-notes__header bg-[#eaf2ff]"
        onClick={() => setOpen((v) => !v)}
      >
        <span className="kx-notes__left">
          <span className="kx-notes__icon" aria-hidden="true">
            <IconInfo />
          </span>
          <span className="kx-notes__title">
            Important Notes &amp; Disclaimers
          </span>
        </span>
        <span className="kx-notes__chev" aria-hidden="true">
          <svg viewBox="0 0 20 20">
            <path
              fill="currentColor"
              d="M5.7 7.3a1 1 0 0 1 1.4 0L10 10.2l2.9-2.9a1 1 0 1 1 1.4 1.4l-3.6 3.6a1 1 0 0 1-1.4 0L5.7 8.7a1 1 0 0 1 0-1.4Z"
            />
          </svg>
        </span>
      </button>
      {open ? (
        <div className="kx-notes__body">
          <ul>
            <li>
              Tax-loss harvesting is currently not allowed under Indian tax
              regulations. Please consult your tax advisor before making any
              decisions.
            </li>
            <li>
              Tax harvesting does not apply to derivatives or futures. These are
              handled separately as business income under tax rules.
            </li>
            <li>
              Price and market value data is fetched from Coingecko, not from
              individual exchanges. As a result, values may slightly differ from
              the ones on your exchange.
            </li>
            <li>
              Some countries do not have a short-term / long-term bifurcation.
              For now, we are calculating everything as long-term.
            </li>
            <li>
              Only realized losses are considered for harvesting. Unrealized
              losses in held assets are not counted.
            </li>
          </ul>
        </div>
      ) : null}
    </section>
  );
}

function GainsCard(props: {
  title: string;
  variant: "pre" | "post";
  st: { profits: number; losses: number };
  lt: { profits: number; losses: number };
  realisedValue: number;
  savings?: number;
}) {
  const stNet = props.st.profits - props.st.losses;
  const ltNet = props.lt.profits - props.lt.losses;

  return (
    <section
      className={`kx-card kx-card--${props.variant}`}
      aria-label={props.title}
    >
      <h2 className="kx-card__title">{props.title}</h2>
      <header className="kx-card__header">
        <div className="kx-card__cols">
          <span>Short-term</span>
          <span>Long-term</span>
        </div>
      </header>

      <div className="kx-card__rows">
        <div className="kx-card__row">
          <span className="kx-card__label">Profits</span>
          <span className="kx-card__val">{formatINR(props.st.profits)}</span>
          <span className="kx-card__val">{formatINR(props.lt.profits)}</span>
        </div>
        <div className="kx-card__row">
          <span className="kx-card__label">Losses</span>
          <span className="kx-card__val">
            {formatSignedINR(-props.st.losses)}
          </span>
          <span className="kx-card__val">
            {formatSignedINR(-props.lt.losses)}
          </span>
        </div>
        <div className="kx-card__row kx-card__row--net">
          <span className="kx-card__label">Net Capital Gains</span>
          <span className="kx-card__val">{formatSignedINR(stNet)}</span>
          <span className="kx-card__val">{formatSignedINR(ltNet)}</span>
        </div>
      </div>

      <div className="kx-card__footer">
        <div className="kx-card__realised">
          <span className="kx-card__realisedLabel">
            {props.variant === "pre"
              ? "Realised Capital Gains: "
              : "Effective Capital Gains: "}
          </span>
          <span className="kx-card__realisedValue">
            {formatSignedINR(props.realisedValue)}
          </span>
        </div>

        {typeof props.savings === "number" && props.savings > 0 ? (
          <div className="kx-card__savings" role="status">
            <span className="kx-card__spark" aria-hidden="true">
              ✨
            </span>
            <span>
              You are going to save upto{" "}
              <strong>{formatINR(props.savings)}</strong>
            </span>
          </div>
        ) : null}
      </div>
    </section>
  );
}

function HoldingsTable(props: {
  holdings: Holding[];
  selectedIds: Set<string>;
  onToggle: (id: string) => void;
  onToggleAll: (checked: boolean) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? props.holdings : props.holdings.slice(0, 5);

  const allChecked =
    props.selectedIds.size > 0 &&
    props.selectedIds.size === props.holdings.length;
  const someChecked =
    props.selectedIds.size > 0 &&
    props.selectedIds.size < props.holdings.length;

  return (
    <section className="kx-tableWrap" aria-label="Holdings">
      <header className="kx-tableHeader">
        <h3 className="kx-tableTitle">Holdings</h3>
      </header>

      <div className="kx-table">
        <div className="kx-tr kx-tr--head">
          <div className="kx-td kx-td--check">
            <input
              type="checkbox"
              aria-label="Select all holdings"
              checked={allChecked}
              ref={(el) => {
                if (el) el.indeterminate = someChecked;
              }}
              onChange={(e) => props.onToggleAll(e.target.checked)}
            />
          </div>
          <div className="kx-td kx-td--asset">Asset</div>
          <div className="kx-td">Holdings</div>
          <div className="kx-td">Total Current Value</div>
          <div className="kx-td">Short-term</div>
          <div className="kx-td">Long-term</div>
          <div className="kx-td"> Amount to Sell</div>
        </div>

        {visible.map((h, visibleIdx) => {
          const baseIdx = props.holdings.indexOf(h);
          const id = holdingId(h, baseIdx >= 0 ? baseIdx : visibleIdx);
          const checked = props.selectedIds.has(id);
          const stColor =
            h.stcg.gain < 0 ? "neg" : h.stcg.gain > 0 ? "pos" : "muted";
          const ltColor =
            h.ltcg.gain < 0 ? "neg" : h.ltcg.gain > 0 ? "pos" : "muted";

          return (
            <div key={id} className={`kx-tr ${checked ? "is-selected" : ""}`}>
              <div className="kx-td kx-td--check">
                <input
                  type="checkbox"
                  aria-label={`Select ${h.coin}`}
                  checked={checked}
                  onChange={() => props.onToggle(id)}
                />
              </div>
              <div className="kx-td kx-td--asset">
                <div className="kx-asset">
                  <img
                    className="kx-asset__logo"
                    src={h.logo}
                    alt=""
                    loading="lazy"
                  />
                  <div className="kx-asset__meta">
                    <div className="kx-asset__name">{h.coinName}</div>
                    <div className="kx-asset__sym">{h.coin}</div>
                  </div>
                </div>
              </div>
              <div className="kx-td">
                <div className="kx-stack">
                  <div className="kx-main kx-main--total">
                    {formatNumber(h.totalHolding, { maximumFractionDigits: 6 })}{" "}
                    <span className="kx-asset__sym">{h.coin}</span>
                  </div>
                  <div className="kx-sub kx-sub--currentPrice">
                    {formatINR(h.currentPrice, { maximumFractionDigits: 2 })}
                  </div>
                </div>
              </div>
              <div className="kx-td">
                <div className="kx-stack">
                  <div className="kx-main kx-sub--average">
                    {formatINR(h.averageBuyPrice, { maximumFractionDigits: 2 })}
                  </div>
                </div>
              </div>
              <div className="kx-td">
                <div className={`kx-stack kx-stack--${stColor}`}>
                  <div className="kx-main">
                    {formatSignedINR(h.stcg.gain, { maximumFractionDigits: 2 })}
                  </div>
                  <div className="kx-sub">
                    {formatNumber(h.stcg.balance, { maximumFractionDigits: 6 })}{" "}
                    {h.coin}
                  </div>
                </div>
              </div>
              <div className="kx-td">
                <div className={`kx-stack kx-stack--${ltColor}`}>
                  <div className="kx-main">
                    {formatSignedINR(h.ltcg.gain, { maximumFractionDigits: 2 })}
                  </div>
                  <div className="kx-sub">
                    {formatNumber(h.ltcg.balance, { maximumFractionDigits: 6 })}{" "}
                    {h.coin}
                  </div>
                </div>
              </div>
              <div className="kx-td">
                {checked ? (
                  <span className="kx-pill">
                    {formatNumber(h.totalHolding, { maximumFractionDigits: 6 })}
                  </span>
                ) : (
                  <span className="kx-muted">-</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {props.holdings.length > 5 ? (
        <button
          type="button"
          className="kx-viewAll"
          onClick={() => setExpanded((v) => !v)}
        >
          {expanded ? "View less" : "View all"}
        </button>
      ) : null}
    </section>
  );
}

export function TaxLossHarvestingPage() {
  const [holdingsState, setHoldingsState] = useState<ApiState<Holding[]>>({
    status: "loading",
  });
  const [gainsState, setGainsState] = useState<
    ApiState<{
      stcg: { profits: number; losses: number };
      ltcg: { profits: number; losses: number };
    }>
  >({
    status: "loading",
  });

  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    let cancelled = false;

    fetchHoldings()
      .then((data) => {
        if (cancelled) return;
        setHoldingsState({ status: "success", data });
      })
      .catch(() => {
        if (cancelled) return;
        setHoldingsState({
          status: "error",
          message: "Failed to load holdings.",
        });
      });

    fetchCapitalGains()
      .then((data) => {
        if (cancelled) return;
        setGainsState({ status: "success", data: toBreakdown(data) });
      })
      .catch(() => {
        if (cancelled) return;
        setGainsState({
          status: "error",
          message: "Failed to load capital gains.",
        });
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const holdings = useMemo(
    () => (holdingsState.status === "success" ? holdingsState.data : []),
    [holdingsState],
  );
  const base = gainsState.status === "success" ? gainsState.data : null;

  const selectedHoldings = useMemo(() => {
    if (!holdings.length) return [];
    const out: Holding[] = [];
    holdings.forEach((h, idx) => {
      const id = holdingId(h, idx);
      if (selectedIds.has(id)) out.push(h);
    });
    return out;
  }, [holdings, selectedIds]);

  const after = useMemo(() => {
    if (!base) return null;
    return applyHoldingsSelection(base, selectedHoldings);
  }, [base, selectedHoldings]);

  const preRealised = base ? realised(base) : 0;
  const postRealised = after ? realised(after) : 0;
  const savings = preRealised > postRealised ? preRealised - postRealised : 0;

  function toggle(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll(checked: boolean) {
    if (!holdings.length) return;
    setSelectedIds(() => {
      if (!checked) return new Set();
      const next = new Set<string>();
      holdings.forEach((h, idx) => next.add(holdingId(h, idx)));
      return next;
    });
  }

  return (
    <div className="kx-page">
      <header className="kx-topbar">
        <div className="kx-brand" aria-label="KoinX">
          <span className="kx-brand__text">Koin</span>
          <span className="kx-brand__x">X</span>
        </div>
        <button className="kx-menuBtn" type="button" aria-label="Menu">
          <span />
          <span />
          <span />
        </button>
      </header>

      <main className="kx-super-main-container">
        <div className="kx-titleRow">
          <h1 className="kx-h1">Tax Harvesting</h1>
          <a className="kx-link" href="#" onClick={(e) => e.preventDefault()}>
            How it works?
          </a>
        </div>

        <NotesAccordion />

        {gainsState.status === "error" ? (
          <div className="kx-alert">{gainsState.message}</div>
        ) : null}

        <div className="kx-cards">
          <div className="kx-cardCol">
            {base ? (
              <GainsCard
                title="Pre Harvesting"
                variant="pre"
                st={base.stcg}
                lt={base.ltcg}
                realisedValue={preRealised}
              />
            ) : (
              <div
                className="kx-skeleton kx-skeleton--card"
                aria-label="Loading pre harvesting"
              />
            )}
          </div>
          <div className="kx-cardCol">
            {after ? (
              <GainsCard
                title="After Harvesting"
                variant="post"
                st={after.stcg}
                lt={after.ltcg}
                realisedValue={postRealised}
                savings={savings}
              />
            ) : (
              <div
                className="kx-skeleton kx-skeleton--card"
                aria-label="Loading after harvesting"
              />
            )}
          </div>
        </div>

        {holdingsState.status === "error" ? (
          <div className="kx-alert">{holdingsState.message}</div>
        ) : null}

        {holdingsState.status === "success" ? (
          <HoldingsTable
            holdings={holdings}
            selectedIds={selectedIds}
            onToggle={toggle}
            onToggleAll={toggleAll}
          />
        ) : (
          <div
            className="kx-skeleton kx-skeleton--table"
            aria-label="Loading holdings"
          />
        )}
      </main>

      <footer className="kx-footer" />
    </div>
  );
}
