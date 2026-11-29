---
title: "How to Test if a Number Is Prime (Trial Division)"
description: "A simple method to check whether a number is prime by testing divisors up to its square root, with examples like 97, 91 and 221."
silo: "factors-and-multiples"
pubDate: "2026-12-15T09:46:00+05:00"
motif: "factors"
kicker: "Factors & Multiples"
tool: "prime-factorization-calculator"
answer: "To test whether a number is prime, divide it by each prime up to its square root. If none divide it exactly, it is prime. For 97, the square root is about 9.8, and 2, 3, 5 and 7 do not divide it, so 97 is prime."
info: {"kind": "steps", "title": "Is 97 prime?", "steps": ["Square root of 97 is about 9.8.", "Test the primes up to 9: 2, 3, 5, 7.", "None divide 97 exactly.", "So 97 is prime."]}
faqs: [["Why only test up to the square root?", "If a number has a factor larger than its square root, its partner factor is smaller than the square root, so you would already have found it."], ["Is 1 prime?", "No. Primes have exactly two different factors."]]
related: ["prime-factorization-explained", "divisibility-rules", "how-to-list-factors-of-a-number", "how-to-find-the-gcf"]
---

## The method

1. Find the square root of your number (roughly).
2. List the primes up to that value.
3. Divide by each. If any divides evenly, the number is **composite**. If none do, it is **prime**.

## Examples

**97:** square root about 9.8. Test 2, 3, 5, 7. None divide it. **97 is prime.**

**91:** square root about 9.5. 91 ÷ 7 = 13. So 91 = 7 × 13 and is **not prime**. (Many people think 91 is prime.)

**221:** square root about 14.9. Test 2, 3, 5, 7, 11, 13. 221 ÷ 13 = 17, so 221 = 13 × 17, **not prime**.

## Quick eliminations

Use the [divisibility rules](/factors-and-multiples/divisibility-rules/) first: even numbers (except 2), numbers ending in 5 (except 5), and digit sums divisible by 3 are not prime.

## Primes to 100

2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97.

For big numbers, use the [prime factorization calculator](/factors-and-multiples/prime-factorization-calculator/).
