# Code Clarity, Ownership & Mentorship Rules

## 1. Readability & AI Ownership

- Write clear, explicit, self-documenting code with descriptive names (e.g., `fetchFilteredRecords` instead of `getData`).
- Keep functions small and single-purpose (**under 35 lines**). Split complex logic into well-named helpers.
- Avoid dense one-liners, nested ternaries, unnecessary abstractions, or "magic" wrapper layers.
- Keep data fetching, business logic/state updates, and UI rendering in separate functions.

## 2. Comment the "Why", Not Just the "What"

- Add concise `# WHY ...:` (Python) or `// WHY ...:` (JS/TS) comments above non-obvious patterns (`selectinload`, soft deletes, transaction boundaries, `debounce`, `Map`/`Set`, nullish coalescing `??`, `Promise.all`, `useEffect` cleanup).
- Place a brief step-by-step execution flow comment at main entry points (`main.py`, `App.tsx`/`App.jsx`, page controllers).

## 3. Security & Privacy Hygiene

- Never hardcode secrets, API keys, passwords, tokens, or real private/PII data anywhere in source files, seed scripts, fixtures, or tests. Always load sensitive configuration from environment variables.

## 4. Mandatory 3-Bullet "How to Explain This" Summary

Whenever generating or modifying non-trivial logic, conclude your response with a brief **3-bullet "How to Explain This"** summary so the developer can confidently explain and debug every line in a 1-on-1 code review:

- **Data flow:** How data moves from input/request through each layer to the response or UI.
- **Edge-case handling:** Which failure modes, nulls, duplicates, or constraints are handled and how.
- **Key library calls:** The core framework, ORM, or React APIs used and why each was chosen.
