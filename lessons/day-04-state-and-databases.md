# Day 4: state, SQL vs NoSQL, consistency

**Big question:** when is a relational database the wrong choice, and what do you lose by leaving it?

## 1. The picture

```mermaid
flowchart TB
    Q{"How will you<br/>read the data?"}
    Q -->|"many ways, with relations"| R["Relational<br/>PostgreSQL, MySQL"]
    Q -->|"one whole object at a time,<br/>shape varies"| D["Document<br/>MongoDB"]
    Q -->|"by exact key, very fast"| K["Key-value<br/>Redis"]
    Q -->|"by key and range,<br/>enormous volume"| W["Wide-column<br/>Cassandra, ScyllaDB"]
    Q -->|"by time window"| T["Time series<br/>TimescaleDB, InfluxDB"]
    Q -->|"by similarity of meaning"| V["Vector<br/>pgvector, Chroma"]
    classDef ask fill:#fff0c7,stroke:#d99a00,color:#4d3700
    classDef data fill:#1b2130,stroke:#1b2130,color:#fefefe
    class Q ask
    class D,K,R,T,V,W data
```

*Figure 4.1: Start from how the data is read, then choose the kind of database.*

You know vector databases from RAG. Same logic: it exists because "find similar" is an access pattern a normal index can't serve.

**The core difference.** In a relational database you model the *facts*, then ask any question. In most NoSQL databases you model the *questions*, and new questions may need a new copy of the data.

## 2. Documents: embed or reference?

A MongoDB document is like a JSON object. The main decision is what goes inside.

```mermaid
flowchart LR
    subgraph EMBED["Embed: one trip to read"]
        E["Machine 42<br/>name, location<br/>sensors: list of 6"]
    end
    subgraph REF["Reference: no unlimited growth"]
        M2["Machine 42"] --- R1["readings for one hour<br/>(bucket)"]
        M2 --- R2["readings for next hour<br/>(bucket)"]
    end
    EMBED ~~~ REF
    classDef good fill:#d8f3e5,stroke:#00915a,color:#06402a
    classDef data fill:#1b2130,stroke:#1b2130,color:#fefefe
    class R1,R2 good
    class E,M2 data
    style EMBED fill:none,stroke:#8a93a6
    style REF fill:none,stroke:#8a93a6
```

*Figure 4.2: Embedding keeps everything in one document. Buckets stop it from growing forever.*

| Embed when | Reference when |
|---|---|
| read together | read separately |
| few and limited (6 sensors) | grows without limit (readings) |
| belongs to one parent | shared by many |

MongoDB limits a document to 16 MB. That's a hint as much as a limit: a document that keeps growing is a design mistake.

**"Schemaless" is misleading.** The schema still exists, in the code that reads the data. With no rules in the database, five versions of the shape pile up, and the reading code handles all of them.

## 3. Consistency: do we all see the same thing?

To survive a crash and serve more reads, databases keep copies (**replicas**). Copying takes time.

```mermaid
sequenceDiagram
    participant T as Technician
    participant P as Primary
    participant R as Replica
    T->>P: Close alert 7
    P-->>T: Done
    T->>R: Show my alerts
    R-->>T: Alert 7 is still open!
    P->>R: (a moment later) alert 7 closed
```

*Figure 4.3: A replica that is a moment behind shows an alert that was already closed.*

- **Strong consistency:** every read sees the latest write. Slower, and sometimes unavailable.
- **Eventual consistency:** copies agree after a while. Faster, more available, sometimes stale.

**CAP, said properly.** When the network between copies is cut (a *partition*), you must choose: refuse some requests to stay correct (**C**), or answer with possibly old or conflicting data (**A**). You don't choose whether partitions happen. You see this for real on day 18.

> **Stop and predict.** Which needs strong consistency: spare-part stock, the live temperature chart, "machine stopped" safety status, number of report views?
>
> *Stock and safety status: strong. Chart and views: eventual is fine. The choice is per piece of data, not per company.*

## 4. Real case: Discord changes database twice

**Act 1.** Discord starts in 2015 with one MongoDB. At around 100 million messages, data and indexes no longer fit in memory and response times become unpredictable. They move to Cassandra, because their access pattern is simple: "latest messages in this channel".

**Act 2.** By early 2022: 177 Cassandra nodes and trillions of messages. Messages are grouped by channel and time period, and each group (**partition**) lives on a few nodes. Predict: what happens when a huge server posts an announcement?

```mermaid
flowchart LR
    U["Thousands open<br/>the same channel"] --> P["Same partition"] --> N["Same few nodes<br/>overloaded"] --> S["Other channels on<br/>those nodes slow down too"]
    classDef who fill:#dce8ff,stroke:#0a5cff,color:#0b2255
    classDef bad fill:#ffe0dd,stroke:#e6261f,color:#5e110d
    classDef ask fill:#fff0c7,stroke:#d99a00,color:#4d3700
    class U who
    class N,S bad
    class P ask
```

*Figure 4.4: A hot partition: one popular channel slows down its neighbours.*

That is a **hot partition**. They moved to ScyllaDB, but also put a small service in front that merges identical requests: if 1,000 people ask for the same row at once, the database is asked **once**. After the move they ran 72 nodes instead of 177, and slow reads of old messages went from 40-125 ms to about 15 ms (p99).

**Why it matters**
- MongoDB wasn't a mistake. It let them launch. The mistake would have been building for trillions of messages with zero users.
- A new database didn't remove hot partitions by itself. The design in front of it mattered too.
- Averages hid the problem. They looked at **p99**: the time that 99% of requests stay under.

## 5. In real code

The "one document per sensor per hour" idea, with MongoDB. The document first, then the code that builds it.

**The document**

```json
{
  "sensor_id": 7,
  "hour": "2026-03-02T10:00:00Z",
  "count": 3,
  "max": 81.2,
  "readings": [
    { "at": "2026-03-02T10:00:01Z", "value": 79.8 },
    { "at": "2026-03-02T10:00:02Z", "value": 81.2 },
    { "at": "2026-03-02T10:00:03Z", "value": 80.9 }
  ]
}
```

**Python (PyMongo)**

```python
buckets.create_index([("sensor_id", 1), ("hour", 1)], unique=True)

def save_reading(sensor_id: int, at: datetime, value: float) -> None:
    hour = at.replace(minute=0, second=0, microsecond=0)
    buckets.update_one(
        {"sensor_id": sensor_id, "hour": hour},              # which bucket
        {
            "$push": {"readings": {"at": at, "value": value}},
            "$inc": {"count": 1},
            "$max": {"max": value},                          # keep the maximum ready
        },
        upsert=True,                                         # create it if missing
    )

def hourly_max(sensor_id: int, since: datetime) -> list[dict]:
    return list(buckets.find(
        {"sensor_id": sensor_id, "hour": {"$gte": since}},
        {"_id": 0, "hour": 1, "max": 1},                     # don't load the readings
    ).sort("hour", 1))
```

**What to notice**
- At one reading per second a bucket stops at 3,600 entries. That's the difference between "embed" and "embed something that grows forever".
- `max` is a copy of what's already in `readings`. It is denormalised *on purpose*, to answer one frequent question quickly. The same atomic update keeps both in sync.
- MongoDB doesn't enforce the shape. Typing `"vlaue"` once would be stored happily. You must add validation yourself.
- Recent MongoDB versions have **time-series collections** that do this grouping for you. It's still worth knowing what happens inside.

## 6. Look at it live

Open a chat app on your phone and on your computer. Turn off the phone's internet and send a message from it. What does the interface show? When you reconnect, in which order do messages appear? You're watching eventual consistency being made pleasant for humans.

## 7. Hard questions

<details><summary>1. A colleague wants MongoDB "because sensor data is JSON". Answer.</summary>

The transport format doesn't decide the storage. Ask how it will be read, how fast it grows, and which rules must hold. Readings are regular: sensor, time, value. That suits a relational or time-series table. MongoDB is reasonable if each machine type sends a really different structure and you read it as a whole, and it has time-series collections. PostgreSQL can also store JSON in a column. Then consider what the team already runs well: a second database is a permanent cost in backups, monitoring and skills.
</details>

<details><summary>2. You partition readings by day. What's the problem?</summary>

All of today's writes go to the same partition: a hot partition by design. Partition by sensor (or customer) *and* time, so writes spread out and "one sensor, one day" stays together. The general rule: the partition key must spread the load **and** match the queries.
</details>

<details><summary>3. A user saves their profile, the page reloads and shows the old name. They save again. Diagnose and give two fixes.</summary>

They wrote to the primary and read from a replica that is behind. Fixes: read your own writes from the primary for a short time after a change; or show the value returned by the save instead of re-reading. Making all reads strong also works but throws away the benefit of replicas.
</details>

<details><summary>4. A replica is not a backup. Why?</summary>

A replica copies everything, including mistakes. Delete a table by accident and the replica deletes it within milliseconds. Replicas protect from a *machine* failing. Backups protect from *people and bugs*, because they let you go back in time. GitLab learns this on day 17.
</details>

<details><summary>5. LineSense has 20 customers and 1 developer. Relational data, 5,000 readings per second, one AI feature that searches manuals. How many databases?</summary>

Start with one: PostgreSQL, with time partitioning or a time-series extension for readings, and a vector extension for the manuals. One thing to back up, monitor and secure. Write down the number that would make you split, for example "when readings queries at p99 exceed 500 ms after tuning". That is a decision with an exit, not a guess about the future.
</details>

**Next:** [Exam 1](../exams/exam-1.md)
