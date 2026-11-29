---
title: "Partial Fraction Decomposition Explained"
description: "How to split a rational expression into partial fractions for distinct and repeated linear factors, with step-by-step examples."
silo: "fractions"
pubDate: "2026-12-02T10:28:00+05:00"
motif: "bars"
kicker: "Fractions"
tool: "partial-fraction-decomposition-calculator"
answer: "Partial fraction decomposition splits a rational expression into a sum of simpler fractions. Factor the denominator, write one fraction per factor with an unknown numerator, multiply out and solve for the unknowns. For example, (x + 7) / ((x − 1)(x + 3)) = 2/(x − 1) − 1/(x + 3)."
info: {"kind": "steps", "title": "Decomposing (x + 7)/((x − 1)(x + 3))", "steps": ["Write A/(x − 1) + B/(x + 3).", "Multiply through: x + 7 = A(x + 3) + B(x − 1).", "Put x = 1: 8 = 4A, so A = 2.", "Put x = −3: 4 = −4B, so B = −1."]}
faqs: [["When do I need long division first?", "When the degree of the numerator is at least the degree of the denominator, divide first and decompose the remainder."], ["What about quadratic factors?", "An irreducible quadratic factor needs a numerator of the form Ax + B. The calculator on this site currently covers linear factors only."]]
related: ["how-to-add-fractions", "how-to-find-the-gcf", "how-to-simplify-fractions", "equivalent-fractions-explained"]
---

## The idea

Adding fractions combines pieces into one fraction. Partial fractions does the reverse: it breaks one complicated fraction back into pieces. This is useful for integrating rational functions and for Laplace transforms.

## Case 1: Distinct linear factors

**Decompose (x + 7) / ((x − 1)(x + 3))**

1. Write the form: A/(x − 1) + B/(x + 3).
2. Multiply both sides by (x − 1)(x + 3): x + 7 = A(x + 3) + B(x − 1).
3. Choose values that kill a term. Let x = 1: 8 = 4A, so A = 2.
4. Let x = −3: 4 = −4B, so B = −1.

Result: **2/(x − 1) − 1/(x + 3)**.

Check by recombining: 2(x + 3) − (x − 1) = x + 7. ✓

## Case 2: Repeated linear factors

A repeated factor (x − 1)² needs a term for each power.

**Decompose (2x + 4)/(x − 1)²**

1. Form: A/(x − 1) + B/(x − 1)².
2. 2x + 4 = A(x − 1) + B.
3. Let x = 1: 6 = B.
4. Compare x terms: A = 2.

Result: **2/(x − 1) + 6/(x − 1)²**.

## Case 3: Numerator degree too high

If the numerator's degree is not smaller than the denominator's, divide first. For x³/((x − 1)(x + 1)) = x³/(x² − 1), division gives x with remainder x, so x³/(x² − 1) = x + x/((x − 1)(x + 1)) = x + (1/2)/(x − 1) + (1/2)/(x + 1).

## Checklist

- Factor the denominator fully.
- One unknown per power of each factor.
- Solve using substitution or by matching coefficients.
- Check by recombining.

Try the [partial fraction calculator](/fractions/partial-fraction-decomposition-calculator/).
