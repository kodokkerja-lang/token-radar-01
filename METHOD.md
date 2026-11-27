# Method — Token Radar, model radar-2

Token Radar reads one sealed snapshot of every protocol DefiLlama tracks and answers one question: of the protocols that still record no token, which launches would be worth the most, and how would a farmer position for them?

## The input

The snapshot carries ten fields per protocol: slug, name, category, chains,
total value locked, seven-day change, market cap, listing date, tracker id,
and symbol. A protocol "records no token" when its market cap, tracker id,
and symbol are all absent — a statement about the record, not the world. The
snapshot also names a watchlist of forty protocols at or above a fifty
million dollar floor. The watchlist is the floor of the board, never its
ceiling: the radar adds every other protocol that passes the same filter
below the floor, so the board covers early names the floor leaves out.

## The implied value

Each ranked protocol gets one number, its implied launch value in dollars:

    implied = TVL x category multiple x growth multiplier
                  x maturity multiplier x chain multiplier

The category multiple is a fee-velocity tier: the fastest fee-turning kinds of
finance — exchanges, lending, derivatives — score 0.30; yield and prediction
markets 0.26 to 0.28; allocators, real-world assets, and indexes 0.22; anything
unnamed or unlisted 0.20. Growth is 1 + clamp(change_7d, -60, 120) / 100 x 0.6:
up 50 percent in a week scores 1.30, down 60 percent scores 0.64, a missing
change counts as zero. Maturity runs from 0.60 for a newborn protocol to 1.00
at three years old, rising linearly; a missing listing date counts as one year
old (0.73). Chain breadth is 1.00 on one chain, 1.05 on two, 1.10 on three or
more. The result is rounded to a whole dollar and floored at one. Every
multiplier is shown on the board, so any row can be recomputed by hand from the
snapshot alone. Nothing outside the snapshot enters the number.

## The rankable filter

A protocol reaches the board only if it records no token and is not, by
construction, a product of a token that already trades. The filter sets aside
centralised exchanges, bridges, liquid-staking and restaking receipts,
wrapped stablecoins, bitcoin-pegged products, stablecoin systems, versioned
pools, wrapped or staked names, and exchange products. Watchlist members are
never set aside: the board covers the watchlist in full even where a member
fails this filter. Live-token protocols are kept apart in their own view,
shown with their market cap — a fact, not a model.

## The farm plan

Every row carries a seven-step plan, derived from the protocol's own record — never from a hand-written list:

1. Use a fresh wallet that holds only the funds you plan to farm.
2. Take one qualifying position in the protocol's main action.
3. Make one qualifying action each week.
4. Do one more kind of action than the first, so the wallet shows more than one behaviour.
5. Hold the position for at least thirty to sixty days.
6. Check the protocol's own points page, and claim only from its link.
7. Keep a farm log of the wallet, the dates, and every transaction.

Capital is sized from the protocol's own TVL — $50 below $100M, $100 up to
$1B, $150 up to $5B, $250 above that — and younger protocols get the longer
hold. Confidence is a 0-to-1 score built only from record completeness: one
quarter each for a tracker id, a listing date, a seven-day change, and a TVL
above zero. It is metadata only — it never enters the implied value, the
rank, or the filter — and a ranked row tops out at 0.75 because a pre-token
protocol has no tracker id. That is honest, not a bug.

## What the model does not claim, and its limits

The implied value is not a prediction of a token's price, market cap, or
launch date. It is a ranking device: it orders protocols by how much value a
launch would have to capture if fees turned into token value at the rate the
category usually turns them. A top-ranked protocol may never launch a token,
and a launch may still be worth far less — or far more — than the implied
value. The farm plan raises the odds of qualifying for an allocation; it does
not guarantee one, and it never promises a return. The snapshot is a single
day, so a protocol that launched its token the day after, or whose record was
incomplete that day, is ranked on stale facts. The filter reads names and
categories, so a renamed product or a miscategorised protocol can slip
through or be wrongly set aside. The model has no view of team, audits,
insiders, vesting, or jurisdiction. Treat the board as a shortlist for
further research, not as a buy list.
