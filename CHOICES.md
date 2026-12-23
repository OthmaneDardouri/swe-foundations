# Choices cheat sheet

Defaults, not laws. The last column matters most: a rule you can't break on purpose is a rule you don't understand yet.

| Decision | Good default | Why | Change your mind when... |
|---|---|---|---|
| Database | Relational (PostgreSQL) | Constraints, transactions, flexible queries | access is always by one key, at huge scale, or documents really vary |
| Architecture | Modular monolith | One deploy, simple calls, easy refactoring | parts need different scaling, or teams block each other's releases |
| Communication | Synchronous HTTP | Simple to follow and debug | the work is slow, bursty, or the caller doesn't need the result now |
| Slow work | Queue and worker | The user isn't left waiting, retries are easy | it takes well under a second and must be confirmed immediately |
| Caching | None | A cache is a second copy that can be wrong | you measured a slow, frequently repeated read |
| Abstraction | Wait for the second or third real use | The wrong abstraction costs more than duplication | the boundary is external (database, payment, LLM): isolate it early |
| Tests | Many unit, some integration, few end-to-end | Fast feedback, precise failures | the logic is mostly glue: then favour integration tests |
| UI state | As local as possible | Fewer things change together | two distant parts of the screen must agree |
| Server data in the UI | Treat it as a cache | The server owns the truth | the app must work offline |
| Rendering | Server-rendered for public pages, client-rendered for internal tools | First load and search engines vs rich interaction | measure on real users' devices |
| Login | A proven provider or library | Home-made login is where breaches start | almost never |
| Permissions | Deny by default, check on the server | The client can always be bypassed | never |
| Release | Small, gradual, reversible | Limits how many users a mistake reaches | never for risky changes |
| Retry | Limited, with backoff and jitter, only if idempotent | Unlimited retries turn a slowdown into an outage | the error is permanent (bad input): don't retry |
| LLM call | Treat as slow, costly, sometimes wrong | It is an unreliable dependency | never |

## Five questions for any design

1. What is the **source of truth** for each piece of data?
2. What happens if this step runs **twice**?
3. What happens if this dependency is **slow**, not just down?
4. How do we **know** it's broken before a customer tells us?
5. How do we **undo** it?
