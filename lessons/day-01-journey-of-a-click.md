# Day 1: the journey of a click

**Big question:** a technician clicks "Show machine 42". What happens before the chart appears?

## 1. The picture

```mermaid
sequenceDiagram
    participant B as Browser
    participant D as DNS
    participant L as Load balancer
    participant A as App server
    participant DB as Database
    B->>D: Where is linesense.example?
    D-->>B: At this IP address
    B->>L: Open connection (TCP), agree on encryption (TLS)
    B->>L: HTTP GET /machines/42
    L->>A: Forward to a healthy server
    A->>A: Who are you? Are you allowed?
    A->>DB: Read machine 42
    DB-->>A: Rows
    A-->>B: 200 OK with JSON
    B->>B: Draw the chart
```

*Figure 1.1: One request, from a click to the chart, and back.*

| Step | Job | Everyday comparison |
|---|---|---|
| **DNS** | turns a name into an address | the phone book |
| **TCP** | delivers data complete and in order | registered mail |
| **TLS** | encrypts, and proves who the server is | a sealed envelope with an ID check |
| **HTTP** | the format of the request and the answer | the language of the letter |
| **Load balancer** | spreads work, avoids broken servers | the receptionist |
| **App server** | applies the rules | the clerk |
| **Database** | remembers | the archive |

## 2. Why so many layers?

Each layer hides one problem from the one above. The app server never thinks about lost packets, because TCP does. That is **abstraction**: use something without knowing its inside.

The price: when something breaks, the symptom shows up far from the cause. "The site is down" could be any row in the table.

## 3. Two ideas to keep forever

**Latency and throughput are different.** Latency is how long one request takes. Throughput is how many finish per second. A motorway with more lanes has more throughput, but your own trip isn't shorter.

**Every trip has a cost.** Rough orders of magnitude, worth remembering:

```mermaid
flowchart LR
    M["Memory<br/>about 100 nanoseconds"] --> S["SSD read<br/>about 100 microseconds"] --> N["Same data centre<br/>about 0.5 milliseconds"] --> W["Across an ocean<br/>about 100 milliseconds"]
    classDef good fill:#d8f3e5,stroke:#00915a,color:#06402a
    classDef bad fill:#ffe0dd,stroke:#e6261f,color:#5e110d
    classDef ask fill:#fff0c7,stroke:#d99a00,color:#4d3700
    class M,S good
    class W bad
    class N ask
```

*Figure 1.2: Rough time for one operation. Each step to the right is hundreds of times slower.*

One trip across an ocean costs about as much as a million memory reads. That's why chatty designs (50 small requests instead of 1) feel slow even on fast servers.

**Stateless servers.** HTTP doesn't remember you: each request must carry who you are. If the app server also keeps nothing important in its own memory, any server can answer any request, so you can add servers or lose one safely. State goes to the database.

> **Stop and predict.** LineSense keeps the technician's half-written report in the app server's memory. What happens with 3 servers? What happens at the next release?
>
> *With 3 servers, the next click may reach a server that has never seen the report. At the next release the process restarts and the report is gone.*

## 4. Real case: Facebook disappears, October 2021

**Situation.** Facebook, Instagram and WhatsApp vanish worldwide for about six hours. The servers have power and the data is intact. Stop here and predict: which step in the first diagram broke?

```mermaid
flowchart TB
    A["Maintenance command<br/>meant to measure capacity"] --> B["Takes down the whole<br/>internal backbone"]
    X["Audit tool should have<br/>blocked it, but had a bug"] -.-> A
    B --> C["DNS servers can't reach<br/>the data centres"]
    C --> D["They declare themselves unhealthy<br/>and stop announcing their address"]
    D --> E["The internet can't find<br/>any Facebook name"]
    B --> F["Internal tools are down too"]
    F --> G["Engineers need physical access,<br/>recovery is slow"]
    classDef bad fill:#ffe0dd,stroke:#e6261f,color:#5e110d
    classDef ask fill:#fff0c7,stroke:#d99a00,color:#4d3700
    class B,C,D,E,F,G bad
    class A,X ask
```

*Figure 1.3: How one maintenance command removed Facebook from the internet.*

**Why it matters**
- Withdrawing an unhealthy DNS server is a *good* rule when one site fails. When every site looks unhealthy at once, the same rule removes everything. Safety mechanisms need a case for "everybody is failing".
- The tools to fix the network depended on the network. Your recovery path must not depend on the thing that broke.
- DNS was where people *saw* the problem. The cause was the backbone.

## 5. In real code

The "App server" box from the first diagram, in the two languages you'll meet most. Read it from top to bottom: it's the same journey.

**Python (FastAPI)**

```python
@app.get("/machines/{machine_id}")               # HTTP: verb + address
def show_machine(
    machine_id: int,                             # "abc" is refused before we run
    user: User = Depends(current_user),          # who are you?
    db=Depends(get_db),                          # state lives here, not in memory
):
    row = db.execute(
        "SELECT id, name, customer_id FROM machine WHERE id = ?", (machine_id,)
    ).fetchone()

    if row is None or row["customer_id"] != user.customer_id:   # are you allowed?
        raise HTTPException(status_code=404)

    return {"id": row["id"], "name": row["name"]}   # turned into JSON for you
```

**C# (.NET)**

```csharp
app.MapGet("/machines/{id:long}", async (long id, CurrentUser user, MachineStore store) =>
{
    var machine = await store.FindAsync(id);      // the thread is free while we wait

    if (machine is null || machine.CustomerId != user.CustomerId)
        return Results.NotFound();

    return Results.Ok(new { machine.Id, machine.Name });
}).RequireAuthorization();
```

**What to notice**
- DNS, TCP and TLS don't appear at all. Lower layers did their job, so this code never thinks about them. That's abstraction paying off.
- Nothing is kept between requests. Any copy of this server could answer the next click.
- Both frameworks *give* the function its user and its database. You'll see why on day 7.

## 6. Look at it live

Open any website, press F12 and choose the **Network** tab. Reload.
1. How many requests did one page need?
2. Click the first one and open **Timing**. Which part is waiting for the server, and which is download?
3. Find one request that isn't status 200. What happened?

## 7. Hard questions

Answer out loud before opening.

<details><summary>1. The site works for you but not for a colleague in another office. Which layers do you suspect first, and how do you separate them?</summary>

Things that differ per user: DNS cache, local network or proxy, a single bad server behind the load balancer, permissions. Separate them by asking: does the name resolve to the same address? Does a connection open? Is there an HTTP status? A status code means the network worked and the problem is in the app or its permissions. No status at all points to DNS, network or TLS.
</details>

<details><summary>2. You double the number of app servers and the page is exactly as slow. Why?</summary>

You added throughput, not latency. If one request is slow because of a slow query, every server waits for the same query. It may even get worse, because more servers open more connections to the same database. More servers help only when requests were *queueing* for servers.
</details>

<details><summary>3. Page A makes 40 requests that depend on each other. Page B makes 40 parallel requests. Network delay is 100 ms. Compare them.</summary>

Dependent requests add up: about 40 x 100 ms = 4 seconds of pure delay. Parallel ones overlap: close to 100 ms plus processing, within connection limits. So count the longest *chain*, not the number of requests.
</details>

<details><summary>4. The load balancer health check asks each server "is the database OK?". The database slows down for 20 seconds. What happens?</summary>

All servers fail the check together, and the load balancer removes all of them. A slow service becomes a full outage: the Facebook pattern. Check in the load balancer whether *this server* works. Report shared dependencies separately. Also define what to do when all look unhealthy, for example keep sending traffic.
</details>

<details><summary>5. "Stateless servers" but users stay logged in. Where is the state?</summary>

Either in a shared store (the browser sends a session ID, the server looks it up) or in the token the browser sends (signed, so it can't be altered). The server process itself keeps nothing it can't lose. The trade-off comes back on day 14: a stored session is easy to cancel, a signed token is not.
</details>

**Next:** [Day 2](day-02-apis-are-contracts.md)
