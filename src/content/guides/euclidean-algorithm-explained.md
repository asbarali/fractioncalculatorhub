---
title: "The Euclidean Algorithm: Find the GCF Fast"
description: "Learn the Euclidean algorithm for the greatest common divisor with step-by-step examples for 48 and 18, and 1071 and 462."
silo: "factors-and-multiples"
pubDate: "2026-12-15T21:42:00+05:00"
motif: "factors"
kicker: "Factors & Multiples"
tool: "gcf-calculator"
answer: "The Euclidean algorithm finds the GCF by repeated division. Divide the larger number by the smaller, replace the larger with the remainder, and repeat until the remainder is 0. The last non-zero remainder is the GCF. For 48 and 18 the GCF is 6."
info: {"kind": "steps", "title": "GCF of 48 and 18", "steps": ["48 ÷ 18 = 2 remainder 12.", "18 ÷ 12 = 1 remainder 6.", "12 ÷ 6 = 2 remainder 0.", "The last non-zero remainder is 6, so GCF = 6."]}
faqs: [["Why does it work?", "Any number that divides both a and b also divides the remainder a − qb, so the GCF of a and b equals the GCF of b and the remainder."], ["Is it faster than prime factors?", "For large numbers, yes, because you never need to factorise."]]
related: ["how-to-find-the-gcf", "prime-factorization-explained", "lcm-vs-gcf-differences", "how-to-simplify-fractions"]
---

## The steps

1. Divide the larger number by the smaller and note the remainder.
2. Replace (larger, smaller) with (smaller, remainder).
3. Repeat until the remainder is 0.
4. The GCF is the last non-zero remainder.

## Example 1: GCF(48, 18)

- 48 = 2 × 18 + 12
- 18 = 1 × 12 + 6
- 12 = 2 × 6 + 0

GCF = **6**.

## Example 2: GCF(1071, 462)

- 1071 = 2 × 462 + 147
- 462 = 3 × 147 + 21
- 147 = 7 × 21 + 0

GCF = **21**.

## Finding the LCM afterwards

LCM = (a × b) ÷ GCF. For 48 and 18: 864 ÷ 6 = **144**.

## When to use it

Use it when the numbers are big or awkward to factorise. For small numbers, listing factors or using primes is fine.

Compare it with other methods in [how to find the GCF](/factors-and-multiples/how-to-find-the-gcf/), or check with the [GCF calculator](/factors-and-multiples/gcf-calculator/).
