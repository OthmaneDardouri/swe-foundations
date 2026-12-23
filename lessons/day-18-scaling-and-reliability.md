# Day 18: scaling and reliability

**Big question:** LineSense goes from 100 machines to 10,000. What breaks first?

## 1. The picture

```mermaid
flowchart LR
    U["Users"] --> CDN["CDN<br/>static files"]
    CDN --> LB["Load balancer"]
    LB --> A1["App"]
    LB --> A2["App"]
    LB --> A3["App"]
    A1 --> C[("Cache")]
    A2 --> C
    A1 --> P[("Primary DB<br/>writes")]
    P --> R[("Replica<br/>reads")]
    A3 --> R
    A2 --> Q["Queue"]
    Q --> W1["Worker"]
    Q --> W2["Worker"]
    W1 --> P
```

Don't draw this on day one. **Each box is the answer to a measured problem**, and each brings a new way to fail.

| Order | Try | Because |
|---|---|---|
| 1 | Measure and fix the slow query | often 10x for an hour's work |
| 2 | Bigger machine (**vertical**) | simple, but has a ceiling and is one point of failure |
| 3 | More app servers (**horizontal**) | easy *if they're stateless* (day 1) |
| 4 | Cache repeated reads | the fastest query is the one you don't run |
| 5 | Move slow work to a queue | absorbs peaks |
| 6 | Read replicas | but reads may be stale (day 4) |
| 7 | Split the data (**sharding**) | last: hard to undo |

App servers scale easily. **The database is almost always what runs out first**, because state is hard to copy.

## 2. Caching

```mermaid
flowchart LR
    A["App"] --> C{"In cache?"}
    C -->|"yes: hit"| F["Fast answer"]
    C -->|"no: miss"| D[("Database")] --> S["Save it with<br/>an expiry time"] --> F
```

A cache is a **second copy of the truth that is allowed to be wrong for a while**. Decide how long "a while" is for each piece of data.

- **Expiry (TTL):** simple, stale up to that time.
- **Invalidate on write:** fresher, and easy to forget in one place.
- **Stampede:** a popular entry expires and 5,000 requests hit the database together. Let *one* refresh it while the others wait. It's Discord's trick from day 4.

## 3. Queues

A queue lets the receiver work at its own pace. It turns a peak into a line.

- **At-least-once delivery** is the normal promise: a message may come twice, so workers must be **idempotent** (day 2 again).
- **Dead-letter queue:** a message that fails 5 times is set aside, so it doesn't block the rest.
- **Watch the age of the oldest message.** A queue hides overload: everything looks fine while users wait an hour. If work arrives faster than you process it *on average*, a queue only delays the failure.

## 4. When a dependency is slow

Slow is worse than down. Down fails at once. Slow holds your threads, until you're down too: a **cascading failure**.

```mermaid
stateDiagram-v2
    [*] --> Closed
    Closed --> Open: too many failures
    Open --> HalfOpen: after a pause
    HalfOpen --> Closed: a test call works
    HalfOpen --> Open: still failing
    note right of Open: don't call,<br/>fail fast or use a fallback
```

This is a **circuit breaker**, like the one in your home. Use it together with:

| Tool | Does | Without it |
|---|---|---|
| **Timeout** | stops waiting | one slow service freezes all |
| **Retry with backoff and jitter** | survives a short glitch | everyone retries together and finishes it off |
| **Bulkhead** | separate limits per dependency, like a ship's compartments | AI reports use up all connections, alerts stop |
| **Rate limit** | caps each customer | one customer hurts all |
| **Load shedding** | refuses some work early | everything becomes slow for everyone |
| **Graceful degradation** | less, but working | all or nothing |

> **Stop and predict.** 3 layers, each retrying 3 times. The database fails. How many calls hit it per user click?
>
> *Three attempts at each layer: 3 x 3 x 3 = 27. This is how retries turn a small problem into an outage. Retry in one layer only, with a limit.*

## 5. Real case: GitHub, 21 October 2018

**Situation.** Routine work on network equipment cuts the link between GitHub's East Coast hub and its main East Coast data centre for **43 seconds**. The service is degraded for **24 hours and 11 minutes**. Predict: how do 43 seconds become a day?

```mermaid
flowchart TB
    A["43 s cut"] --> B["Automatic failover:<br/>West Coast is promoted to primary"]
    A --> C["East has a few seconds of writes<br/>that never reached West"]
    B --> D["Link returns,<br/>apps write to West"]
    C --> E["Both sides have writes<br/>the other lacks"]
    D --> E
    E --> F{"Choose"}
    F -->|"quick: go back East,<br/>lose data"| X["Rejected"]
    F -->|"slow: keep all data,<br/>stay degraded"| Y["Chosen:<br/>restore, resync, catch up"]
    Y --> Z["Apps in the East now write<br/>across the country: too slow"]
```

This is **CAP on a real night**. During the partition the system chose availability. Then the two sides had different histories (**split brain**), and merging them took a day. One of the busiest clusters had just 954 such writes in the affected window.

**Why it matters**
- They openly chose **data integrity over uptime**. For a place that stores people's work, it's the right order. Decide yours *before* the incident.
- The failover did exactly what it was configured to do. Nobody had tested that the apps could *live* with the result. They later stopped it from promoting a primary in another region.
- Recovery creates its own load: over 5 million webhooks and 80,000 page builds were waiting. Plan for the return, not only the fall.

## 6. Look at it live

Do the numbers for LineSense: 10,000 machines, 20 sensors each, one reading per second, 50 bytes per reading. Writes per second? GB per day? Per year? Now: does anyone need one-second data from last year?

<details><summary>Check</summary>

200,000 readings per second. 10 MB per second, about 864 GB per day, about 315 TB per year, before indexes and copies. Nobody needs it all in full detail: keep raw data for 30 days, one-minute averages for a year, hourly ones forever. **The best scaling technique is often to need less.**
</details>

## 7. Hard questions

<details><summary>1. You add a cache with a 10-minute expiry. The app is fast. The cache server dies. What happens?</summary>

All traffic hits a database that has long been too small to handle it alone, so everything goes down. The cache quietly became a requirement. Plan for it: a cache cluster, a limit on calls to the database, shedding part of the load, and a test: can we survive with an empty cache? The same happens after a restart that clears it.
</details>

<details><summary>2. Alerts must be processed exactly once. Your queue promises at-least-once. Solve it.</summary>

True exactly-once *delivery* can't be guaranteed over an unreliable network. You get exactly-once *effect*: at-least-once delivery plus an idempotent worker. Give each alert an ID and record "processed" in the same transaction as the result. For outside effects such as an SMS, pass an idempotency key if the provider supports it, or accept a rare duplicate. A duplicate alarm is better than a missed one.
</details>

<details><summary>3. The site slows down every day at 9:00. Average CPU is 30%. Give three hypotheses and how to test each.</summary>

(a) Everybody logs in and an expensive query runs: check the slowest queries at 9:00. (b) Connections to the database run out, so requests wait: check pool usage and waiting time, which CPU doesn't show. (c) A scheduled job or cache expiry at the same time: check the job timetable and the hit rate. Low CPU with slow answers means *waiting*, so look for what is being waited for.
</details>

<details><summary>4. A dependency is failing. When is retrying harmful?</summary>

When the error is permanent (bad request, no permission). When the operation isn't idempotent. When the dependency is overloaded, since retries add load. When the user has already left. When several layers retry. Retry only temporary errors, few times, with growing random waits and an overall time limit.
</details>

<details><summary>5. Your boss wants LineSense "ready for a million machines". You have 200. Answer.</summary>

Ask what's behind it: a real deal, or a wish? Then separate cheap from expensive. Do now what is cheap and hard to change later: stateless servers, partitioning by customer and time, IDs that don't run out, idempotent ingestion. Don't build now: sharding, several regions, twenty services. Show the numbers: today's load, what the current design can take (test it), and which part breaks first at 10x. Design for about 10x, and know what you'd change for 100x.
</details>

**Next:** [Day 19](day-19-ai-in-production.md)
