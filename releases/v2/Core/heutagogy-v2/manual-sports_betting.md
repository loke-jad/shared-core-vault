---
id: "manual-sports_betting"
title: "Manual sports_betting"
type: "note"
status: "staged"
created: "2026-12-29"
updated: "2026-12-29"
source: "sports_betting.flow.json"
tags: ["playbook","heutagogy-v2","manual"]
confidence: "medium"
reviewed_by: ""
---

# Manual sports_betting

Generic offline reference for `consult_manual(domain_key, query)`. Practice-only by default; faded across practice rounds; OFF in the primary Round 2 eval.

## Primer

### Odds conversions  `sports_betting.convert`

Decimal odds = payout per unit stake including stake. American positive A: decimal = 1 + A/100. American negative A: decimal = 1 + 100/|A|. Implied probability = 1 / decimal. Fractional f: decimal = 1 + f.

*Tags:* odds, decimal, american, implied, probability · *Source basis:* general formula reference

## Idiom

### Bookmaker margin and fair odds  `sports_betting.margin`

Sum implied probabilities over all outcomes; the excess over 1 is the overround. Multiplicative normalization: fair probability = implied / sum. Fair decimal odds = 1 / fair probability. Two-way and three-way markets use the same approach.

*Tags:* margin, overround, devig, fair, normalize · *Source basis:* general formula reference

### Expected value  `sports_betting.ev`

EV per unit stake = p * (decimal - 1) - (1 - p) = p * decimal - 1, where p is the true or fair win probability. EV% = EV * 100. Positive EV means the offered price is higher than the fair price.

*Tags:* ev, expected value, probability · *Source basis:* general formula reference

### Kelly staking  `sports_betting.kelly`

Full Kelly fraction f = (b * p - q) / b, where b = decimal - 1 and q = 1 - p. Fractional Kelly multiplies f by a factor such as 1/2. Apply caps after scaling. Never stake a negative fraction; treat it as no bet.

*Tags:* kelly, staking, fraction, cap · *Source basis:* general formula reference

### Parlays and arbitrage  `sports_betting.parlay`

Parlay decimal odds = product of leg decimal odds (independent legs). Parlay probability = product of leg probabilities. Arbitrage exists when the sum of 1/best_decimal across outcomes is below 1; stake proportional to 1/odds.

*Tags:* parlay, arbitrage, product, stake · *Source basis:* general formula reference

## Checklist

### Output format and rounding  `sports_betting.output`

Round as requested (often 4 decimals for probabilities). Return probabilities as fractions between 0 and 1 unless percentages are requested. Output valid JSON with the exact keys.

*Tags:* rounding, json, format · *Source basis:* general checklist

## Diagnostic lookup (symptom → check → idiom/fix)

| Symptom | Check | Idiom / fix | Card |
|---|---|---|---|
| Converted odds far from expected | Was the sign of the American odds handled with the right formula? | Apply the positive or negative formula according to the sign | `sports_betting.convert` |
| Fair probability equals raw implied probability | Was the overround removed by dividing by the sum of implied probabilities? | Normalize by the total implied probability | `sports_betting.margin` |
| EV sign or magnitude wrong | Is p the fair probability and is the offered decimal price used? | Recompute p * decimal - 1 | `sports_betting.ev` |
| Kelly fraction off by a factor | Was full Kelly returned where fractional Kelly was requested, or the reverse? | Apply the requested fraction and then the cap | `sports_betting.kelly` |
