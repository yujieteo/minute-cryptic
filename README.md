# One-Minute Guardian Cryptic Trainer

A deep, low-friction, single-word cryptic crossword trainer built from primary sources:

- **Syllabus:** All 18 mechanisms from Alan Connor’s [*How to solve cryptic crosswords – the ultimate beginner’s guide*](https://www.theguardian.com/crosswords/crossword-blog/2024/oct/21/how-to-solve-cryptic-crosswords-the-ultimate-beginners-guide) (The Guardian, 21 Oct 2024), organised into a 3-tier directed acyclic Knowledge Graph.
- **Corpus:** 192 verbatim single-word clues harvested directly from published Guardian Quick Cryptic, Quiptic, Everyman, Cryptic, and Prize puzzles across 17 favourite setters (Araucaria, Paul, Rufus, Picaroon, Nutmeg, Tramp, Philistine, Boatman, Vlad, Vulcan, Pasquale, Brummie, Qaos, Puck, Everyman, Carpathian, Brendan), each carrying a **mechanically verified Ximenean parse AST** (`src/verify.ts`).
- **Syllabus tree & exercise picker:** Visual 18-node SVG Knowledge Graph showing FIRe prerequisite edges; click any syllabus node to browse and launch specific exercises.
- **Learning engine:** True **Hierarchical Spaced Repetition (HSRS)** with **Fractional Implicit Repetition (FIRe)** from Justin Skycak’s [*The Math Academy Way*](https://www.justinmath.com/files/the-math-academy-way.pdf) (Ch. 4, 18, 19, 29): downward implicit repetition credit along encompassing edges, upward failure penalty propagation, targeted prerequisite remediation, early-repetition discounting, adaptive scaffold fading, and strict interleaving.
- **Anti-procrastination loop:** Built on Joe Hudson’s emotional learning practices ([/essays/joe-hudson-toolkit/](https://teoyujie.org/essays/joe-hudson-toolkit/)): zero streak guilt, no punitive timer, optional **Enjoy first** surface-appreciation lens, and an on-demand 10-second **Double Blind / VIEW** somatic reset right at the moment of stuckness.
- **Interface:** Minimalist single-column UI adhering strictly to Emil Kowalski’s design-engineering invariants (light-only, `cubic-bezier(0.23, 1, 0.32, 1)`, ≤300 ms transitions, hover-guarded `:hover`, 44 px tap targets, zero inline styles).

## Verify locally

```bash
bun test
bun run verify
```

Live deployment: [https://teoyujie.org/minute-cryptic/](https://teoyujie.org/minute-cryptic/)
