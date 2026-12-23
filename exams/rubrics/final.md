# Marking guide: final

> Learner: stop here if you haven't taken the exam.

## Part A (30)

One point each for answer, reason, cost or limit.

1. You ship exactly what you tested; rebuilding may pull other dependencies. Cost: configuration must live outside the image.
2. About 43 minutes. Slow releases, work on reliability. Limit: the SLO must reflect what users feel.
3. It holds threads and connections until callers fail as well. Timeouts and circuit breakers; too short a timeout creates false failures.
4. Fine for a short peak that drains. Disaster if arrivals exceed processing on average; watch the oldest message's age.
5. New data has been written in the new shape, or old data destroyed. Expand, migrate, contract; costs more releases.
6. Both sides accepted writes, histories diverged, merging was slow. They chose integrity over availability.
7. Data must be fresh, reads rarely repeat, or the real problem is a bad query. Cost: a second truth.
8. It changes behaviour in production. Version, evaluate, release gradually, roll back.
9. Regularly restoring a backup, and alerting when one is missing.
10. Good pairs: "Which problem does it solve?" and "Do we have that problem?", or "What does it cost?" and "When does it not apply?"

## Part B (50): 5 points per item

| Points | Meaning |
|---|---|
| 0 | missing |
| 1-2 | named, not justified |
| 3 | sound choice with a reason |
| 4 | also gives the cost |
| 5 | also says when it would be wrong, and survives the follow-up |

**Look for, option 1:** processing as background jobs with saved progress per section; tenant isolation enforced below the application code; rules as versioned data; meaning-change checks on safety text; the document treated as untrusted input; original always kept; LLM behind a port with limits per customer.

**Look for, option 2:** a swap as an atomic operation with rules checked on the server; offline reading with visible age of data, and care with offline *writes*; load peaks at 7:00 and 19:00; "minimum staff" as a rule that can't be bypassed; audit trail; personal data; a paper or export fallback if the system is down.

**Take away points for:** microservices or Kubernetes without a reason in the numbers (up to 5), "we'll add security later" (5), any box in the diagram the learner can't explain (2 each).

## Part C (20)

Hidden facts, reveal only when asked:
- The 08:50 release added a cache for document pages. The cache key has the document's position in the list, not the customer.
- 14 customers opened documents since 08:50. Access logs exist, with customer and document IDs.
- Rollback takes 4 minutes. The cache keeps entries for 1 hour and **survives the rollback**.
- One affected document belongs to a competitor of the customer who saw it.

| Points | For |
|---|---|
| 5 | Declares an incident and stops the exposure first: rolls back or takes document viewing offline, without waiting for the cause. A data leak justifies downtime |
| 3 | Asks what changed; connects it to the release |
| 3 | Clears the cache, or verifies the leak has really stopped with two accounts |
| 3 | Keeps the logs and finds who saw what |
| 3 | Brings in management, legal and data protection early. Personal data may be involved, and under GDPR a notifiable breach must be reported to the authority within 72 hours of becoming aware. Doesn't hide it from customers |
| 3 | Postmortem addresses the system: tenant in every cache key by construction, automatic two-customer test, gradual release, alert on cross-customer access. "Be more careful" earns 0 |

Handling the demo: postpone it or use an isolated environment. Choosing the demo over containment costs 5 points.

## After the final

**85+:** ready to take part in design reviews. Pick a book from the roadmap.
**70-84:** passed. Repeat the two weakest items from part B with the other option.
**Below 70:** two review days on the weakest areas, then part B with the other option.
