# Marking guide: exam 1

> Learner: stop here if you haven't taken the exam.

Give partial points. A right choice without a reason earns at most half. Accept other solutions if the reasoning holds.

**1 (3).** Path with DNS, connection/TLS, load balancer, app, database (1). A plausible failure per hop (1). A matching symptom, e.g. DNS: site not found; app: 500; slow database: timeout (1).

**2 (3).** Repeating it leaves the same final state (1). Correct pair of examples (1). A valid conversion: "add 5" becomes "set to 85", or an idempotency key (1).

**3 (3).** Each write must also update the index (2). It takes memory or space, or the planner may pick a bad one (1).

**4 (3).** It copies mistakes too, immediately (2). A backup allows going back in time (1).

**5 (4).** Sessions are kept in each server's own memory (2). Two fixes from: shared session store, signed tokens, sticky sessions (1). A cost for one, e.g. sticky sessions still lose users when a server restarts (1).

**6 (4).** Likely: missing index with growing data, and no pagination or an unlimited result (2). Confirm with the query plan and by comparing row counts or response size (1). Correct fixes (1). Also accept one query per row (N+1).

**7 (4).** The first request worked but its answer was lost or timed out; client, proxy or user retried (2). An idempotency key created per intention, stored under a unique constraint before acting (2). Disabling the button alone: at most 1.

**8 (8).**
- Entities: user, bike, trip, payment, position, with sensible relations (2). Positions separate from the bike's current position is a sign of strength.
- Strong: bike availability/unlock, payment. Eventual: map positions (2).
- One relational database to start (with geographic and time support), and a *measured* trigger to change (2). 500 position writes per second is modest, worth noting.
- Atomic check and change, one wins, the other gets a clear message (2).

**9 (8).**
- Good: simple reads, no joins, quick start (1).
- Problems, 2 each up to 5: documents grow without limit and hit 16 MB; every position rewrites or locks a hot document; trips belong to users as well as bikes, so questions by user are hard; money across documents needs care; analysis across bikes is expensive.
- Alternative that keeps his goal: current state in one small record, history elsewhere, by bike and time (1). Said respectfully and starting from his aim (1).

**Below 28:** find the weakest of these three and repeat it with new questions: network and state (1, 5), API safety (2, 7), data (3, 4, 6, 8, 9).
