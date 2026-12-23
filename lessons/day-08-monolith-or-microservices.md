# Day 8: monolith or microservices

**Big question:** should LineSense be one program or twenty?

## 1. The picture

```mermaid
flowchart TB
    subgraph M["MONOLITH: one program, no clear borders"]
        X["everything mixed"] --> DB1[("one database")]
    end
    subgraph MM["MODULAR MONOLITH: one program, clear borders"]
        A["Alerts"] --- R["Reports"]
        R --- U["Users"]
        A --> DB2[("one database,<br/>each module owns its tables")]
        U --> DB2
    end
    subgraph MS["MICROSERVICES: many programs, network between them"]
        A3["Alerts"] <-->|network| R3["Reports"]
        R3 <-->|network| U3["Users"]
        A3 --> D1[("db")]
        R3 --> D2[("db")]
        U3 --> D3[("db")]
    end
    M --> MM --> MS
    classDef who fill:#dce8ff,stroke:#0a5cff,color:#0b2255
    classDef good fill:#d8f3e5,stroke:#00915a,color:#06402a
    classDef bad fill:#ffe0dd,stroke:#e6261f,color:#5e110d
    classDef data fill:#1b2130,stroke:#1b2130,color:#fefefe
    class A3,R3,U3 who
    class A,R,U good
    class X bad
    class D1,D2,D3,DB1,DB2 data
    style M fill:none,stroke:#8a93a6
    style MM fill:none,stroke:#8a93a6
    style MS fill:none,stroke:#8a93a6
```

*Figure 8.1: Three shapes for the same product.*

The usual mistake is to think the choice is between the first and the third. The middle one is often right.

**Borders and deployment are separate decisions.** Good borders come from day 6. Microservices don't give you good borders. They make bad ones very expensive.

## 2. What changes when a function call becomes a network call

| | Inside one program | Across the network |
|---|---|---|
| Speed | nanoseconds | milliseconds |
| Failure | it runs, or everything is down | it can fail alone, be slow, or answer twice |
| Changing data in two parts | one transaction | no simple transaction |
| Changing the interface | the compiler or tests tell you | two versions live at once |
| Debugging | one stack trace | search logs in five places |

## 3. When microservices are worth it

```mermaid
flowchart TB
    A{"Do teams block each<br/>other's releases?"} -->|yes| MS["Consider splitting<br/>along team lines"]
    A -->|no| B{"Does one part need very<br/>different scale, hardware<br/>or isolation?"}
    B -->|yes| MS2["Split out that one part"]
    B -->|no| MM["Modular monolith"]
    classDef who fill:#dce8ff,stroke:#0a5cff,color:#0b2255
    classDef good fill:#d8f3e5,stroke:#00915a,color:#06402a
    classDef ask fill:#fff0c7,stroke:#d99a00,color:#4d3700
    class MS,MS2 who
    class MM good
    class A,B ask
```

*Figure 8.2: Two good reasons to split a system. Without them, don't.*

The strongest reason is about **people**: 200 engineers can't release one program together. This is related to **Conway's law**: systems tend to copy the communication structure of the organisation that builds them.

A technical reason you know: model inference on GPUs. It scales differently, costs differently and is released differently from a web API. Splitting out that *one* part is sensible.

**The worst of both: the distributed monolith.** Many services that must all be released together, or that share one database. You pay for the network and get no independence.

## 4. Two ways for services to talk

```mermaid
flowchart LR
    subgraph SYNC["Synchronous: ask and wait"]
        A1["Alerts"] -->|"who is on shift?"| B1["Users"]
    end
    subgraph ASYNC["Asynchronous: announce and move on"]
        A2["Alerts"] -->|"alert raised"| BUS["Event bus"]
        BUS --> R2["Reports"]
        BUS --> N2["Notifications"]
    end
    SYNC ~~~ ASYNC
    classDef who fill:#dce8ff,stroke:#0a5cff,color:#0b2255
    classDef good fill:#d8f3e5,stroke:#00915a,color:#06402a
    classDef ask fill:#fff0c7,stroke:#d99a00,color:#4d3700
    class A1,A2 who
    class B1,N2,R2 good
    class BUS ask
    style SYNC fill:none,stroke:#8a93a6
    style ASYNC fill:none,stroke:#8a93a6
```

*Figure 8.3: Asking and waiting, compared with announcing and moving on.*

- **Synchronous** is easy to follow. But if Users is down, Alerts is down. Chains multiply: five services in a row, each up 99.9% of the time, give about 99.5% together.
- **Asynchronous** separates them in time: Reports can be down and catch up later. The cost is that the data is briefly out of date, messages can arrive twice, and the flow is hard to see.

When a process spans services, there is no shared rollback. A **saga** handles it: each step has a compensating step (book part, if payment fails, release part).

> **Stop and predict.** Alerts calls Users, which calls Sites, which calls Alerts. What do you call this and what can happen?
>
> *A circular dependency. No service can start or be released alone, and under load each can wait for the others until all are stuck. The borders are wrong.*

## 5. Real case: Segment goes back

**Situation.** Segment receives customer events and forwards them to over 100 destinations, such as Google Analytics. At first they shared one queue. One slow destination blocked everyone (**head-of-line blocking**). So they gave each destination its own service and queue. It worked. Then they kept adding destinations. Predict what went wrong at 140 services.

```mermaid
flowchart LR
    S["1 shared queue<br/>one slow destination<br/>blocks all"] --> M["A service per destination<br/>isolated, but 140+ services"] --> P["Shared libraries drift<br/>into many versions,<br/>small team, constant operations"] --> B["One service again,<br/>one version of each library,<br/>a new system for the queues"]
    classDef who fill:#dce8ff,stroke:#0a5cff,color:#0b2255
    classDef good fill:#d8f3e5,stroke:#00915a,color:#06402a
    classDef ask fill:#fff0c7,stroke:#d99a00,color:#4d3700
    class M who
    class B good
    class P,S ask
```

*Figure 8.4: Segment's path: each step solved a real problem and created the next.*

- Each service used shared libraries. Updating one meant testing and releasing over 140 services, so they didn't, and versions drifted apart.
- Several engineers spent most of their time just keeping the system alive.
- After merging, one engineer could release a change to all destinations in minutes.

They were open about what they gave up: a bug in one destination can now crash all of them, and dependency updates affect everyone.

**Why it matters**
- The first split solved a **real** problem. The error was the unit of splitting: one service per *destination*, all owned by the same small team, all changing together.
- The original problem was isolation between *queues*. It could be solved without separate *deployments*.
- Going back isn't failure. The situation had changed.

## 6. In real code

The same question, "who is on shift?", inside one program and then across a network.

**Python: modular monolith**

```python
name = users.on_shift(site_id)          # nanoseconds, and it can't "time out"
```

**Python: microservices**

```python
async def on_shift(http: httpx.AsyncClient, site_id: int) -> str | None:
    try:
        response = await http.get(f"/sites/{site_id}/on-shift", timeout=2.0)
        response.raise_for_status()                    # 4xx and 5xx become errors
        return response.json()["name"]
    except httpx.TimeoutException:                     # slow: did they get it?
        log.warning("users service too slow", extra={"site_id": site_id})
    except httpx.HTTPError as error:                   # down, refused, 500...
        log.warning("users service failed: %s", error)
    return None                                        # caller must handle "unknown"

async def notify(http, sms, alert):
    name = await on_shift(http, alert.site_id)
    if name is None:
        sms.send(EMERGENCY_NUMBER, alert.message)      # a degraded but safe answer
    else:
        sms.send(phone_of(name), alert.message)
```

**What to notice**
- One line became about fifteen, and none of the extra lines are about shifts. That's the price of the network, paid at *every* such call.
- `timeout=2.0` is a decision. Without it, some clients wait for minutes or forever.
- `None` isn't "nobody is on shift". It means "I don't know". Mixing these two up is a classic bug in distributed systems.
- Someone had to decide what happens when the answer is unknown. Here it's an emergency number, because losing an alert is worse than calling the wrong person.

## 7. Look at it live

Think of a shopping site. List 6 areas (search, cart, payment...). For each: does it need different scale? Can it be down while the rest works? Would a different team own it? Which *one* would you split out first?

## 8. Hard questions

<details><summary>1. A startup of 4 people wants microservices "to scale". Convince them in 5 sentences.</summary>

A monolith scales too: run several copies behind a load balancer. With four people there are no teams to separate, so you pay the full price for no benefit. Your borders are still guesses, and moving a border inside one program is a refactor, while between services it's a migration. Every hour on pipelines, tracing and service versions is an hour without customers. Build clear modules now, so you can split the one that needs it, later.
</details>

<details><summary>2. Two services share one database. Why is it a problem if everything works?</summary>

The table is now a hidden interface with no owner. A column rename in one breaks the other, so releases must be coordinated. One service's heavy query slows the other. You have the cost of two services without independence. Give the table one owner and let the other ask through an API or receive events.
</details>

<details><summary>3. A service has 99.9% availability and depends synchronously on 10 others at 99.9%. What can it promise?</summary>

All 11 must work: 0.999 to the power of 11 is about **98.9%**, roughly 8 hours down per month instead of 43 minutes. Improve it by removing dependencies from the critical path: cached answers, asynchronous calls, or a reduced mode when one is missing.
</details>

<details><summary>4. How do you split a monolith without stopping for a year?</summary>

The **strangler fig** approach. Put a routing layer in front. Choose one module with clear borders and a real reason to leave. Clean its border *inside* the monolith first. Build the new service, send it a small part of the traffic, compare results, increase, then delete the old code. Repeat only while there is still a reason. The hard part is the data, so plan who owns it before you start.
</details>

<details><summary>5. A company has one platform with shared login, shared data and several vertical products on top. What belongs in the shared core?</summary>

Only what is the same knowledge for every product: identity, permissions, customers, machine registry, maybe audit and notifications. Not things that merely look alike today (day 6). Each addition to the core couples every product's release to it, so the core must be stable, versioned and small. A good test: does this need to change when *one* product changes its mind? Then it stays in the product.
</details>

**Next:** [Day 9](day-09-testing.md)
