// Token Radar's model, version radar-3: one sealed snapshot in, one ranked board out.
//
// radar-3 changes three things radar-2 got wrong, all from the snapshot's own fields:
//   custodied TVL   Risk Curators, Onchain Capital Allocators and Liquidity Managers hold
//                   other protocols' vault assets, so their TVL is counted again where the
//                   assets sit. Their multiples are cut to a fee-on-AUM tier and every such
//                   row is flagged "custodied TVL" on the board.
//   stablecoin CDPs CDP and CDP Manager join the set-aside filter, as METHOD.md always
//                   claimed. A watchlist CDP (USDD) stays for coverage, flagged and cut.
//   live-token haircut
//                   A watchlist row that fails the rankable filter, and a derivative market
//                   of a token that already trades (a dXXX name, e.g. Bittensor dTAO), is
//                   kept for coverage at a 0.25 haircut with the reason on the row.
//
// The board ranks every protocol that records no token and is not, by construction, a product
// of a token that already trades. The snapshot's watchlist (40 protocols at or above the $50M
// floor) is the floor, never the ceiling: the early radar adds every other protocol that passes
// the same filter below the floor. Protocols set aside, and why, are counted in the dashboard.
//
// Implied value follows only from the snapshot's own figures, never from a name:
//
//   category multiple  how fast this kind of protocol turns TVL into fees a token could capture
//   growth multiplier  1 + clamp(change_7d, -60, 120) / 100 * 0.6
//   maturity           0.6 + min(age_days, 1095) / 1095 * 0.4   (age unknown: 365 days)
//   chain breadth      1.00 on one chain, 1.05 on two, 1.10 on three or more
//   implied            max(1, round(tvl_usd * category * haircut * growth * maturity * chains))
//
// A protocol's token status is what its DefiLlama record says: "records no token" is never
// "has no token". Live-token protocols are kept apart and shown with their market cap, which is
// a fact, not a model.

/** The snapshot's protocol entry: exactly the ten fields the sealed input carries. */
export interface SnapshotProtocol {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
}

/** The whole snapshot document. */
export interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: SnapshotProtocol[];
  watchlist: string[];
}

/**
 * The model's constants, as the dashboard states them. The category multiples are fee-velocity
 * tiers: the fastest fee-turning DeFi (dexes, lending, derivatives) scores highest, capital that
 * mostly sits (bridges, staking pools, stablecoin wrappers) lowest, everything else between.
 */
export interface ModelConstants {
  category_multiple: Record<string, number>;
  category_default: number;
  growth_weight: number;
  growth_floor: number;
  growth_cap: number;
  maturity_floor: number;
  maturity_range: number;
  maturity_days: number;
  unknown_age_days: number;
  chain_two: number;
  chain_many: number;
}

export const MODEL: ModelConstants = {
  category_multiple: {
    Dexs: 0.3,
    Derivatives: 0.3,
    Lending: 0.3,
    'Leveraged Farming': 0.28,
    Yield: 0.28,
    'Yield Aggregator': 0.26,
    CDP: 0.1,
    'Prediction Market': 0.26,
    Options: 0.26,
    'Basis Trading': 0.26,
    'Risk Curators': 0.05,
    'Liquidity Manager': 0.1,
    Farm: 0.26,
    'Interest Rate Derivatives': 0.26,
    'CDP Manager': 0.1,
    'Onchain Capital Allocator': 0.08,
    RWA: 0.22,
    Indexes: 0.22,
    'Uncollateralized Lending': 0.22,
  },
  category_default: 0.2,
  growth_weight: 0.6,
  growth_floor: -60,
  growth_cap: 120,
  maturity_floor: 0.6,
  maturity_range: 0.4,
  maturity_days: 1095,
  unknown_age_days: 365,
  chain_two: 1.05,
  chain_many: 1.1,
};

/** The model's version label: the dashboard names it. */
export const MODEL_VERSION = 'radar-3';

/** The haircut a coverage-only row carries: on the board because the watchlist names it,
 * not because the model ranks it as a clean pre-token launch. */
export const COVERAGE_HAIRCUT = 0.25;

/** Categories whose TVL is other protocols' assets under management, counted again at home. */
export const CUSTODIED_CATEGORIES = new Set(['Risk Curators', 'Onchain Capital Allocator', 'Liquidity Manager']);

/** How many live-token protocols the Live token view carries, by market cap. */
export const LIVE_ROWS = 24;

/** The categories that are, by construction, a product of a token that already trades. */
export const EXCLUDED_CATEGORIES = new Set(['CEX', 'Bridge', 'Canonical Bridge', 'Cross Chain Bridge', 'Liquid Staking', 'Liquid Restaking', 'Restaked BTC', 'Restaking', 'Stablecoin Wrapper', 'Anchor BTC', 'Decentralized BTC', 'Dual-Token Stablecoin', 'CDP', 'CDP Manager']);

/** A farm step: the action, what it costs, and how long it takes. */
export interface FarmStep {
  text: string;
  cost: string;
  time: string;
}

/** One row of board.json: the ranked board's row. */
export interface BoardRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
  token_status: 'pre-token';
  /** Why this row is discounted or coverage-only, or null for a clean pre-token row. */
  flag: string | null;
  age_days: number | null;
  implied_value_usd: number;
  confidence: number;
  model: {
    category_multiple: number;
    haircut_multiplier: number;
    growth_pct: number;
    growth_multiplier: number;
    maturity_multiplier: number;
    chain_multiplier: number;
    age_days: number | null;
  };
  farm_steps: string[];
}

/** The dashboard's compact view of one row, with the farm plan generated in the page. */
export interface RadarRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  age_days: number | null;
  implied_value_usd: number;
  flag: string | null;
  category_multiple: number;
  haircut_multiplier: number;
  growth_multiplier: number;
  maturity_multiplier: number;
  chain_multiplier: number;
}

/** A live-token protocol: it already trades, so the board shows the market's own value. */
export interface LiveRow {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  mcap_usd: number | null;
  change_7d: number | null;
}

/** Why pre-token protocols were set aside from the board, counted by reason. */
export interface SetAside {
  total: number;
  reasons: { reason: string; count: number }[];
}

/** Everything the dashboard needs: the board, the live set, and the model it runs. */
export interface RadarData {
  as_of: string;
  source: string;
  floor_usd: number;
  model: ModelConstants;
  model_version: string;
  watchlist_size: number;
  board_size: number;
  early_size: number;
  live_size: number;
  set_aside: SetAside;
  rows: RadarRow[];
  live: LiveRow[];
}

/** Why the snapshot is not one this model can score. */
export class SnapshotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SnapshotError';
  }
}

const DAY_MS = 86_400_000;

/** A finite number, else `fallback`. */
function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/** A whole day count from `from` to `to`, clamped at zero; null when either date is absent or bad. */
export function ageDays(asOf: string, listedAt: string | null): number | null {
  if (listedAt === null) return null;
  const a = Date.parse(`${asOf}T00:00:00Z`);
  const b = Date.parse(`${listedAt}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(0, Math.floor((a - b) / DAY_MS));
}

/** The category's multiple: its fee-velocity tier, or the default for an unnamed category. */
export function categoryMultiple(category: string | null, model: ModelConstants): number {
  if (category === null) return model.category_default;
  return model.category_multiple[category] ?? model.category_default;
}

/** The chain-breadth multiplier: one chain 1.00, two 1.05, three or more 1.10. */
export function chainMultiplier(chains: string[], model: ModelConstants): number {
  if (chains.length >= 3) return model.chain_many;
  if (chains.length === 2) return model.chain_two;
  return 1;
}

/** The multipliers and the implied value one protocol gets under `model`. */
export function impliedValue(
  protocol: SnapshotProtocol,
  asOf: string,
  model: ModelConstants,
  haircut: number = 1,
): { implied: number; catMult: number; growthPct: number; growthMult: number; maturityMult: number; chainMult: number; age: number | null } {
  const age = ageDays(asOf, protocol.listed_at);
  const rawGrowth = finite(protocol.change_7d, 0);
  const growthPct = Math.min(model.growth_cap, Math.max(model.growth_floor, rawGrowth));
  const growthMult = 1 + (growthPct / 100) * model.growth_weight;
  const ageForModel = age ?? model.unknown_age_days;
  const maturityMult = model.maturity_floor + (Math.min(Math.max(ageForModel, 0), model.maturity_days) / model.maturity_days) * model.maturity_range;
  const catMult = categoryMultiple(protocol.category, model);
  const chainMult = chainMultiplier(protocol.chains, model);
  const implied = Math.max(1, Math.round(protocol.tvl_usd * catMult * haircut * growthMult * maturityMult * chainMult));
  return { implied, catMult, growthPct, growthMult, maturityMult, chainMult, age };
}

/**
 * Confidence: how complete the snapshot's record is for one protocol, on a 0..1 scale.
 *
 * Formula: one quarter each for four facts the record either carries or does not:
 *   +0.25  gecko_id present (the protocol is listed on a price tracker)
 *   +0.25  listed_at present (the protocol has a known listing date, so its age is real)
 *   +0.25  change_7d present (the protocol has a measured seven-day move)
 *   +0.25  tvl_usd above zero (the protocol holds value, not just a name)
 *
 * A row with all four scores 1.00; a row with none scores 0.00. Nothing else enters the
 * number: no price, no category, no chain count, no implied value.
 *
 * Confidence is metadata only. It never enters the implied value, the rank, or the
 * rankable filter — a thin record can still top the board, and a complete record can
 * still sit at the bottom. It exists so a reader can tell at a glance which rows rest
 * on a full record and which rest on a thin one.
 *
 * One honest consequence: a ranked row is pre-token by construction, so its gecko_id
 * is always absent and its confidence tops out at 0.75. That is not a bug — a protocol
 * with no token cannot be listed on a price tracker, and the number says so plainly.
 */
export function confidence(p: SnapshotProtocol): number {
  let n = 0;
  if (p.gecko_id !== null) n++;
  if (p.listed_at !== null) n++;
  if (p.change_7d !== null) n++;
  if (p.tvl_usd > 0) n++;
  return n / 4;
}

/** DefiLlama's version-marker rule: a name ending in a release is a pool of another protocol. */
const VERSIONED = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;
/** A whole word that marks a wrapped or staked product of a token that already trades. */
const WRAPPED_WORD = /\b(wrapped|staked|staking)\b/i;
/** An exchange's name at the start of a protocol name. */
const EXCHANGE_PREFIX = /^(Binance|Coinbase|Bybit|Kraken|Bitget|OKX|Bitfinex|Gemini)\b/;
/** A derivative-market name: a lowercase d welded to a live ticker, as in Bittensor dTAO.
 * The underlying token already trades, so this is a market on it, not a fresh launch. */
const DERIVATIVE_NAME = /\bd[A-Z]{2,}\b/;

/** Whether a protocol records no token at all. */
export function isPreToken(p: SnapshotProtocol): boolean {
  return p.mcap_usd === null && p.gecko_id === null && p.symbol === null;
}

/**
 * Whether a protocol is one the board may rank: pre-token, and not a product of a token that
 * already trades. The rule is the house's own, as far as the snapshot's ten fields can carry
 * it: no bridge (a bridge moves a token that already trades), no liquid-staking receipt, no
 * wrapped stablecoin, no versioned pool, no wrapped or staked name, no exchange product.
 */
export function isRankable(p: SnapshotProtocol): boolean {
  if (!isPreToken(p)) return false;
  if (p.category !== null && EXCLUDED_CATEGORIES.has(p.category)) return false;
  if (VERSIONED.test(p.name)) return false;
  if (WRAPPED_WORD.test(p.name)) return false;
  if (EXCHANGE_PREFIX.test(p.name)) return false;
  if (DERIVATIVE_NAME.test(p.name)) return false;
  return true;
}

/** Why a pre-token protocol is set aside, or null when it is rankable. */
export function setAsideReason(p: SnapshotProtocol): string | null {
  if (!isPreToken(p)) return null;
  if (p.category !== null && EXCLUDED_CATEGORIES.has(p.category)) {
    if (p.category === 'CEX') return 'centralised exchange';
    if (p.category === 'Bridge' || p.category === 'Canonical Bridge' || p.category === 'Cross Chain Bridge') return 'bridge of a token that already trades';
    if (p.category === 'Stablecoin Wrapper') return 'wrapped stablecoin';
    if (p.category === 'Anchor BTC' || p.category === 'Decentralized BTC') return 'bitcoin-pegged product';
    if (p.category === 'Dual-Token Stablecoin') return 'stablecoin system';
    if (p.category === 'CDP' || p.category === 'CDP Manager') return 'stablecoin system (CDP)';
    return 'liquid-staking receipt';
  }
  if (VERSIONED.test(p.name)) return 'versioned pool of another protocol';
  if (WRAPPED_WORD.test(p.name)) return 'wrapped or staked product';
  if (EXCHANGE_PREFIX.test(p.name)) return 'exchange product';
  if (DERIVATIVE_NAME.test(p.name)) return 'derivative market of a token that already trades';
  return null;
}

/**
 * The discount a board row carries and the words that explain it. A row the filter would
 * set aside reaches the board only because the watchlist names it: it stays for coverage
 * at COVERAGE_HAIRCUT, flagged with the set-aside reason. A custodied-TVL row is ranked,
 * but flagged, because its multiple is already cut to a fee-on-AUM tier. Clean rows: no
 * flag, no haircut.
 */
export function flagFor(p: SnapshotProtocol, onWatchlist: boolean): { flag: string | null; haircut: number } {
  const reason = setAsideReason(p);
  if (onWatchlist && reason !== null) {
    return { flag: `coverage only — ${reason}; the watchlist names it, the model discounts it ${COVERAGE_HAIRCUT}x`, haircut: COVERAGE_HAIRCUT };
  }
  if (p.category !== null && CUSTODIED_CATEGORIES.has(p.category)) {
    return { flag: 'custodied TVL — assets of other protocols under management, counted again where they sit; multiple cut to a fee-on-AUM tier', haircut: 1 };
  }
  return { flag: null, haircut: 1 };
}

/** The snapshot's protocol by slug. */
function bySlug(protocols: SnapshotProtocol[]): Map<string, SnapshotProtocol> {
  return new Map(protocols.map((p) => [p.slug, p]));
}

/** The protocols the board ranks, strongest first, with ranks 1..n. */
export function buildBoard(snapshot: Snapshot, model: ModelConstants = MODEL): BoardRow[] {
  const index = bySlug(snapshot.protocols);
  const chosen = new Map<string, SnapshotProtocol>();
  // The watchlist is the floor: every slug on it, even one the snapshot no longer carries.
  for (const slug of snapshot.watchlist) {
    const p = index.get(slug);
    if (p !== undefined) chosen.set(slug, p);
  }
  // The early radar: every other rankable pre-token protocol below the floor. No TVL cap:
  // the whole point of the radar is the early rows the floor leaves out.
  for (const p of snapshot.protocols) {
    if (!chosen.has(p.slug) && isRankable(p)) chosen.set(p.slug, p);
  }

  const watchlist = new Set(snapshot.watchlist);
  const scored = [...chosen.values()].map((p) => {
    const { flag, haircut } = flagFor(p, watchlist.has(p.slug));
    const v = impliedValue(p, snapshot.as_of, model, haircut);
    return { p, flag, haircut, ...v };
  });
  scored.sort((a, b) => b.implied - a.implied || b.p.tvl_usd - a.p.tvl_usd || (a.p.slug < b.p.slug ? -1 : a.p.slug > b.p.slug ? 1 : 0));
  return scored.map((s, i) => ({
    rank: i + 1,
    slug: s.p.slug,
    name: s.p.name,
    category: s.p.category,
    chains: s.p.chains,
    tvl_usd: s.p.tvl_usd,
    change_7d: s.p.change_7d,
    mcap_usd: s.p.mcap_usd,
    listed_at: s.p.listed_at,
    gecko_id: s.p.gecko_id,
    symbol: s.p.symbol,
    token_status: 'pre-token',
    flag: s.flag,
    age_days: s.age,
    implied_value_usd: s.implied,
    confidence: confidence(s.p),
    model: {
      category_multiple: s.catMult,
      haircut_multiplier: s.haircut,
      growth_pct: s.growthPct,
      growth_multiplier: round4(s.growthMult),
      maturity_multiplier: round4(s.maturityMult),
      chain_multiplier: s.chainMult,
      age_days: s.age,
    },
    farm_steps: farmSteps(s.p, s.age).map(stepText),
  }));
}

const round4 = (n: number): number => Math.round(n * 1e4) / 1e4;

/** A step as one string: its action, then its cost and time, within the gate's 20..600 characters. */
export function stepText(step: FarmStep): string {
  let s = `${step.text} Cost: ${step.cost}. Time: ${step.time}.`;
  if (s.length > 600) s = `${s.slice(0, 596)}...`;
  if (s.length < 20) s = `${s} Hold the position and check the protocol's own page.`;
  return s;
}

/** The first chain a protocol names, or a neutral phrase. */
function chainOf(p: SnapshotProtocol): string {
  return p.chains.length > 0 ? p.chains[0]! : 'its main chain';
}

/** How much capital one farm position needs, from the protocol's own TVL. */
function capitalFor(p: SnapshotProtocol): number {
  if (p.tvl_usd >= 5_000_000_000) return 250;
  if (p.tvl_usd >= 1_000_000_000) return 150;
  if (p.tvl_usd >= 100_000_000) return 100;
  return 50;
}

/** How long to hold, from the protocol's age: younger protocols get a longer qualifying window. */
function holdDaysFor(age: number | null): number {
  if (age === null) return 30;
  if (age < 180) return 60;
  if (age < 365) return 45;
  return 30;
}

/** The category's one action, in the words a farmer can follow. */
function actionFor(p: SnapshotProtocol, capital: number, chain: string): string {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return `Supply $${capital} of USDC to ${name} on ${chain} and keep the position open.`;
  if (c.includes('dex') || c.includes('yield') || c.includes('leveraged farm')) return `Provide $${capital} of liquidity to ${name}'s main pool on ${chain} and keep the position open.`;
  if (c.includes('bridge')) return `Bridge $${capital} of USDC to ${chain} through ${name} and use the bridged funds in its app.`;
  if (c.includes('staking') || c.includes('restak')) return `Stake $${capital} of the chain's staking asset through ${name} and keep the receipt.`;
  if (c.includes('perpetual') || c.includes('derivative')) return `Deposit $${capital} of USDC as margin on ${name} and open one small hedge.`;
  if (c.includes('prediction')) return `Fund $${capital} and place one market position on ${name}.`;
  if (c.includes('curator') || c.includes('allocator')) return `Deposit $${capital} into a ${name} vault on ${chain} and keep the shares.`;
  if (c.includes('stable')) return `Mint or deposit $${capital} of the stable asset through ${name} on ${chain}.`;
  if (c.includes('rwa')) return `Mint $${capital} of the protocol's yield asset on ${chain} and hold it.`;
  if (c.includes('insurance')) return `Buy $${capital} of cover from ${name} on ${chain} and keep the policy.`;
  if (c.includes('launchpad')) return `Join ${name}'s next sale on ${chain} with $${capital} and hold what you receive.`;
  if (c.includes('option')) return `Open one small options position on ${name} with $${capital} of collateral and let it run.`;
  if (c.includes('index')) return `Buy $${capital} of the ${name} index on ${chain} and hold the shares.`;
  if (c.includes('payment') || c.includes('card')) return `Route $${capital} of spending through ${name} on ${chain} and keep the account active.`;
  if (c.includes('ai agent')) return `Run one paid task through ${name}'s agent on ${chain} with $${capital} and keep the receipt.`;
  if (c.includes('otc')) return `Place one $${capital} order through ${name} on ${chain} and settle it in full.`;
  return `Deposit $${capital} of USDC into ${name} on ${chain} and keep the position open.`;
}

/** The category family's own rhythm: the weekly action, the second behaviour, and where
 * points are checked. A lending farm, a prediction farm and a curator farm do not look
 * alike, so their plans do not read alike; every line still derives from the record. */
function familyPlan(p: SnapshotProtocol): { weekly: string; second: string; check: string } {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  if (c.includes('lend') || c.includes('collateral'))
    return {
      weekly: `Each week, top up or partly repay the ${name} position so the market sees a live borrower, not a parked deposit.`,
      second: `Borrow a small amount against the supply on ${name}, then repay it in full, so the wallet shows both sides of the market.`,
      check: `Open ${name}'s own points or rewards page and confirm the supply and borrow both registered to your wallet.`,
    };
  if (c.includes('dex'))
    return {
      weekly: `Each week, add a small amount to the ${name} pool or claim and re-add the trading fees it earned.`,
      second: `Swap a small amount through ${name} on a different pair than the pool you fund, so the wallet trades as well as provides.`,
      check: `Open ${name}'s own points or rewards page and confirm the liquidity position, not just the swaps, is counted.`,
    };
  if (c.includes('derivative') || c.includes('option') || c.includes('basis'))
    return {
      weekly: `Each week, open and close one small ${name} position so the account shows recurring trading volume, not one hedge.`,
      second: `Trade a second market on ${name} at small size, so the wallet is not a one-pair account.`,
      check: `Open ${name}'s own points or rewards page and confirm volume, not just margin deposited, is what it counts.`,
    };
  if (c.includes('curator') || c.includes('allocator') || c.includes('liquidity manager'))
    return {
      weekly: `Each week, check the ${name} vault's allocation and add a small deposit to the vault you already hold.`,
      second: `Deposit into a second ${name} vault with a different strategy, so the wallet is spread across its book.`,
      check: `Open ${name}'s own points or rewards page and confirm vault shares held over time, not deposits alone, are counted.`,
    };
  if (c.includes('yield') || c.includes('farm'))
    return {
      weekly: `Each week, claim the ${name} yield and compound it back into the same position.`,
      second: `Enter a second ${name} strategy at small size, so the wallet shows more than one vault.`,
      check: `Open ${name}'s own points or rewards page and confirm the compounded balance is the figure it tracks.`,
    };
  if (c.includes('prediction'))
    return {
      weekly: `Each week, take one small position in a new ${name} market instead of only holding the first.`,
      second: `Provide liquidity to a ${name} market as well as trading one, so the wallet does both jobs.`,
      check: `Open ${name}'s own points or rewards page and confirm settled markets, not open ones, are what it counts.`,
    };
  if (c.includes('rwa'))
    return {
      weekly: `Each week, check the ${name} asset's yield payment landed and leave it invested.`,
      second: `Mint a second ${name} asset or tenor at small size, so the wallet holds more than one issue.`,
      check: `Open ${name}'s own points or rewards page and confirm holding period, not mint size alone, is counted.`,
    };
  if (c.includes('insurance'))
    return {
      weekly: `Each week, confirm the ${name} policy is still active and note its expiry in the farm log.`,
      second: `Buy a second, smaller ${name} policy on a different risk, so the wallet is not a one-policy account.`,
      check: `Open ${name}'s own points or rewards page and confirm active cover days are what it counts.`,
    };
  if (c.includes('payment') || c.includes('card'))
    return {
      weekly: `Each week, route one ordinary payment through ${name} so the account shows real spending rhythm.`,
      second: `Use a second ${name} feature, such as a transfer or a top-up, so the wallet does more than spend.`,
      check: `Open ${name}'s own points or rewards page and confirm settled payments, not balance, are counted.`,
    };
  if (c.includes('chain'))
    return {
      weekly: `Each week, make one real transaction on ${name} — a swap, a transfer or a mint — from the farm wallet.`,
      second: `Use a second application on ${name}, so the wallet's history is not a single contract.`,
      check: `Open ${name}'s own points or rewards page and confirm active weeks, not transaction count alone, are counted.`,
    };
  if (c.includes('index'))
    return {
      weekly: `Each week, check the ${name} index rebalance and add a small amount after it, not before.`,
      second: `Hold a second ${name} index or basket at small size, so the wallet is not a one-product account.`,
      check: `Open ${name}'s own points or rewards page and confirm holding period through a rebalance is counted.`,
    };
  if (c.includes('cdp') || c.includes('stable'))
    return {
      weekly: `Each week, check the ${name} position's collateral ratio and top it up before it drifts.`,
      second: `Use the minted asset once inside ${name}'s own ecosystem, so the wallet does more than mint and sit.`,
      check: `Open ${name}'s own points or rewards page and confirm the position, not the mint alone, is counted.`,
    };
  return {
    weekly: `Each week, repeat the main ${name} action at small size so the wallet shows a rhythm, not a single visit.`,
    second: `Use a second ${name} feature at small size, so the wallet shows more than one behaviour.`,
    check: `Open ${name}'s own points or rewards page and confirm your wallet qualifies, and claim only from the link it publishes.`,
  };
}

/**
 * A protocol's farm plan: seven steps, each an action with a cost and a time. The plan is derived
 * from the protocol's own record (category, chains, TVL, age), never from a hand-written list.
 */
export function farmSteps(p: SnapshotProtocol, age: number | null): FarmStep[] {
  const chain = chainOf(p);
  const capital = capitalFor(p);
  const hold = holdDaysFor(age);
  const action = actionFor(p, capital, chain);
  const family = familyPlan(p);
  return [
    {
      text: `Use a fresh wallet that holds only the funds you plan to farm, and keep its seed phrase offline.`,
      cost: 'under $3 of gas for the first transaction',
      time: '5 minutes',
    },
    {
      text: action,
      cost: `$${capital} of capital and about $${capital >= 150 ? 8 : 4} of gas`,
      time: '15 minutes to set up',
    },
    {
      text: family.weekly,
      cost: 'about $2 of gas a week',
      time: '10 minutes a week',
    },
    {
      text: family.second,
      cost: 'about $2 of gas',
      time: '10 minutes',
    },
    {
      text: `Hold the position for at least ${hold} days so the activity is counted in more than one snapshot.`,
      cost: `the $${capital} stays in the position`,
      time: `${hold} days`,
    },
    {
      text: family.check,
      cost: 'no fee to check, and never pay to claim',
      time: '10 minutes',
    },
    {
      text: `Write the wallet, the dates and every transaction in a farm log, and set a reminder for the end of the hold and any claim window.`,
      cost: 'nothing but the log',
      time: '5 minutes',
    },
  ];
}

/** The live-token protocols, by market cap, for the dashboard's Live token view. */
export function liveRows(snapshot: Snapshot): LiveRow[] {
  return snapshot.protocols
    .filter((p) => !isPreToken(p) && p.category !== 'CEX')
    .sort((a, b) => (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0) || b.tvl_usd - a.tvl_usd)
    .slice(0, LIVE_ROWS)
    .map((p) => ({
      slug: p.slug,
      name: p.name,
      category: p.category,
      chains: p.chains,
      tvl_usd: p.tvl_usd,
      mcap_usd: p.mcap_usd,
      change_7d: p.change_7d,
    }));
}

/** The pre-token protocols the board sets aside, counted by reason. Watchlist members are
 * never counted here: the board covers the watchlist in full, as the gate requires, even
 * where a member fails this filter. */
export function setAside(snapshot: Snapshot): SetAside {
  const watchlist = new Set(snapshot.watchlist);
  const counts = new Map<string, number>();
  let total = 0;
  for (const p of snapshot.protocols) {
    if (watchlist.has(p.slug)) continue;
    const reason = setAsideReason(p);
    if (reason === null) continue;
    total++;
    counts.set(reason, (counts.get(reason) ?? 0) + 1);
  }
  const reasons = [...counts.entries()]
    .map(([reason, count]) => ({ reason, count }))
    .sort((a, b) => b.count - a.count || (a.reason < b.reason ? -1 : 1));
  return { total, reasons };
}

/** A board row's compact form for data.js, with the farm plan generated in the page. */
export function radarRow(row: BoardRow): RadarRow {
  return {
    rank: row.rank,
    slug: row.slug,
    name: row.name,
    category: row.category,
    chains: row.chains,
    tvl_usd: row.tvl_usd,
    change_7d: row.change_7d,
    mcap_usd: row.mcap_usd,
    listed_at: row.listed_at,
    age_days: row.age_days,
    implied_value_usd: row.implied_value_usd,
    flag: row.flag,
    category_multiple: row.model.category_multiple,
    haircut_multiplier: row.model.haircut_multiplier,
    growth_multiplier: row.model.growth_multiplier,
    maturity_multiplier: row.model.maturity_multiplier,
    chain_multiplier: row.model.chain_multiplier,
  };
}

/** Everything the dashboard renders, from the snapshot. */
export function buildRadar(snapshot: Snapshot, model: ModelConstants = MODEL): { board: BoardRow[]; radar: RadarData } {
  const board = buildBoard(snapshot, model);
  const live = liveRows(snapshot);
  const early = board.filter((r) => !snapshot.watchlist.includes(r.slug)).length;
  const radar: RadarData = {
    as_of: snapshot.as_of,
    source: snapshot.source,
    floor_usd: snapshot.floor_usd,
    model,
    model_version: MODEL_VERSION,
    watchlist_size: snapshot.watchlist.length,
    board_size: board.length,
    early_size: early,
    live_size: live.length,
    set_aside: setAside(snapshot),
    rows: board.map(radarRow),
    live,
  };
  return { board, radar };
}

/** The snapshot out of a file's text, refused unless it is the shape the model scores. */
export function parseSnapshot(text: string): Snapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SnapshotError('snapshot.json is not JSON');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new SnapshotError('snapshot.json is not a JSON object');
  const o = raw as Record<string, unknown>;
  if (typeof o.as_of !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.as_of)) throw new SnapshotError('snapshot.json has no as_of date');
  if (typeof o.source !== 'string') throw new SnapshotError('snapshot.json has no source');
  if (typeof o.floor_usd !== 'number' || !Number.isSafeInteger(o.floor_usd) || o.floor_usd <= 0) throw new SnapshotError('snapshot.json has no floor_usd');
  if (!Array.isArray(o.protocols)) throw new SnapshotError('snapshot.json has no protocols array');
  if (!Array.isArray(o.watchlist) || o.watchlist.some((s) => typeof s !== 'string')) throw new SnapshotError('snapshot.json has no watchlist of slugs');
  const protocols = o.protocols.map((v, i) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new SnapshotError(`snapshot.json's protocol ${i} is not an object`);
    const p = v as Record<string, unknown>;
    if (typeof p.slug !== 'string' || typeof p.name !== 'string' || typeof p.tvl_usd !== 'number' || !Number.isFinite(p.tvl_usd)) {
      throw new SnapshotError(`snapshot.json's protocol ${i} lacks a slug, a name or a TVL`);
    }
    return {
      slug: p.slug,
      name: p.name,
      category: typeof p.category === 'string' ? p.category : null,
      chains: Array.isArray(p.chains) ? p.chains.filter((c): c is string => typeof c === 'string') : [],
      tvl_usd: p.tvl_usd,
      change_7d: typeof p.change_7d === 'number' && Number.isFinite(p.change_7d) ? p.change_7d : null,
      mcap_usd: typeof p.mcap_usd === 'number' && Number.isFinite(p.mcap_usd) ? p.mcap_usd : null,
      listed_at: typeof p.listed_at === 'string' ? p.listed_at : null,
      gecko_id: typeof p.gecko_id === 'string' ? p.gecko_id : null,
      symbol: typeof p.symbol === 'string' ? p.symbol : null,
    };
  });
  return {
    as_of: o.as_of,
    source: o.source,
    floor_usd: o.floor_usd,
    protocols,
    watchlist: o.watchlist as string[],
  };
}

/** Why a board is not one the gate will take, or null: coverage, ranks, order, one shared implied value, and farm steps. */
export function boardIssue(board: BoardRow[], snapshot: Snapshot): string | null {
  const slugs = new Set(board.map((r) => r.slug));
  const missing = snapshot.watchlist.filter((s) => !slugs.has(s));
  if (missing.length > 0) return `the board misses ${missing.length} watchlist slug${missing.length === 1 ? '' : 's'}: ${missing.slice(0, 5).join(', ')}`;
  const ranks = board.map((r) => r.rank).sort((a, b) => a - b);
  for (let i = 0; i < ranks.length; i++) if (ranks[i] !== i + 1) return `rank ${i + 1} is ${ranks[i]}`;
  for (let i = 1; i < board.length; i++) if (board[i]!.implied_value_usd > board[i - 1]!.implied_value_usd) return `row ${i + 1} outranks row ${i} on implied value`;
  if (board.length >= 2 && board[0]!.implied_value_usd === board[board.length - 1]!.implied_value_usd) {
    return `all ${board.length} rows share the same implied value $${board[0]!.implied_value_usd}: a board that ranks nothing by value is not a ranking`;
  }
  for (const r of board) {
    const steps = r.farm_steps;
    if (steps.length < 3 || steps.length > 12) return `${r.slug} has ${steps.length} farm steps`;
    for (const s of steps) if (s.length < 20 || s.length > 600) return `${r.slug} has a farm step of ${s.length} characters`;
    if (!Number.isSafeInteger(r.implied_value_usd) || r.implied_value_usd <= 0) return `${r.slug} has implied value ${r.implied_value_usd}`;
  }
  return null;
}

/** A compact data.js: the dashboard's whole dataset as one script, no fetch and no network. */
export function dataScript(radar: RadarData): string {
  return `window.RADAR=${JSON.stringify(radar)};\n`;
}
