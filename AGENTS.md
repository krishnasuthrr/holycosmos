## Documentation & Architecture
- **Read before coding:** Always read `ARCHITECTURE.md` before executing any task to understand the current system design and boundaries.
- **Keep docs in sync:** If your code changes alter the system architecture, data flow, or folder structure, update `ARCHITECTURE.md` in the same pass to reflect those changes.

## Writing code and commenting
- **Explain non-obvious code with comments:** Add short, clear inline comments or brief block comments whenever you write something that might be confusing at first glance—such as:
  - Non-trivial TypeScript interfaces, generics, or type guards (explain what shape they enforce and why), etc.
  - Dense or multi-step logic blocks (explain the intent, edge cases, and flow, not just a line-by-line repeat of the code).
  - Unfamiliar or terse syntax patterns (such as regexes, bitwise operations, chained reducers, or advanced destructuring), etc.
Basically anything which looks confusing, complex
- **Skip obvious comments:** Do not comment self-explanatory assignments, imports, or simple function calls. Focus on *why* a pattern is used and *what* it guarantees.