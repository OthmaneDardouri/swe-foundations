# Day 3: data modelling and SQL

**Big question:** code can be rewritten in a week. Data lives for years. How do you shape it so it stays correct?

## 1. The picture

```mermaid
erDiagram
    CUSTOMER ||--o{ MACHINE : owns
    MACHINE ||--o{ SENSOR : has
    SENSOR ||--o{ READING : produces
    MACHINE ||--o{ ALERT : raises
    TECHNICIAN ||--o{ ALERT : handles
    MACHINE {
        bigint id PK
        bigint customer_id FK
        text name
    }
    READING {
        bigint sensor_id FK
        timestamp measured_at
        double value
    }
    ALERT {
        bigint id PK
        bigint machine_id FK
        text status
    }
```

*Figure 3.1: The LineSense data model. A line ending in three prongs means 'many'.*

- **Primary key (PK):** the unique identity of a row.
- **Foreign key (FK):** a pointer to another row. The database refuses a pointer to nothing.
- **Constraint:** a rule the database enforces for every program, forever.

**Why put rules in the database and not only in the code?** Code has many doors: the API, a script, an import, a colleague fixing data at 2 a.m. A constraint guards all of them.

## 2. Normalisation: say each fact once

```mermaid
flowchart LR
    subgraph BAD["Fact stored many times"]
        direction TB
        R1["reading 1, Line A, Bologna"]
        R2["reading 2, Line A, Bologna"]
        R3["reading 3, Line A, Bolonia"]
        R1 ~~~ R2 ~~~ R3
    end
    subgraph GOOD["Fact stored once"]
        direction TB
        M["machine 42: Line A, Bologna"]
        G1["reading 1 -> 42"]
        G2["reading 2 -> 42"]
        M ~~~ G1 ~~~ G2
    end
    BAD -->|normalise| GOOD
    classDef good fill:#d8f3e5,stroke:#00915a,color:#06402a
    classDef bad fill:#ffe0dd,stroke:#e6261f,color:#5e110d
    classDef data fill:#1b2130,stroke:#1b2130,color:#fefefe
    class G1,G2 good
    class R3 bad
    class M data
    style BAD fill:none,stroke:#8a93a6
    style GOOD fill:none,stroke:#8a93a6
```

*Figure 3.2: Normalisation: the location is stored once, and readings point to it.*

If the machine moves, the bad version needs a million updates, and any mistake leaves two truths. **Normalise by default.** Denormalise (copy on purpose) only for a measured speed problem, and decide who keeps the copies in sync.

One exception that isn't duplication: an invoice must keep the price *at that time*. "Current price" and "price on this invoice" are two different facts.

## 3. Indexes: the back of the book

Without an index, finding sensor 7's readings means scanning every row. With one, the database walks a sorted tree and gets there in a few steps, even with billions of rows.

| | Without index | With index |
|---|---|---|
| Read | scans everything | few steps |
| Write | fast | slower: each index is updated too |
| Space | none | extra |

The order inside a combined index matters. An index on (sensor, time) is like a phone book sorted by surname, then first name: great for "sensor 7, last hour", useless for "everything in the last hour, any sensor".

## 4. Transactions: all or nothing

Closing an alert must set its status **and** write the audit log. A **transaction** guarantees both or neither.

| Letter | Promise | If it's missing |
|---|---|---|
| **A**tomic | all or nothing | alert closed, no log |
| **C**onsistent | constraints hold afterwards | an alert for a machine that doesn't exist |
| **I**solated | parallel work doesn't mix, to a level you choose | two people take the last spare part |
| **D**urable | once confirmed, it survives a crash | a "saved" report is gone |

> **Stop and predict.** Two technicians read "1 spare part left" at the same moment. Each writes "0 left". What went wrong, and is a transaction enough?
>
> *One part was used twice: a **lost update**. A plain transaction at the default level often doesn't prevent it. You need the check and the change as one step ("subtract 1 where stock is above 0"), a lock on the row, or a version number that fails if someone changed it first.*

## 5. Real case: Basecamp runs out of numbers, November 2018

**Situation.** Basecamp suddenly can't save anything: no messages, no to-dos. Everyone can still read. No release, no attack. Predict what could stop *all* writes at once.

Every action adds a row to one very busy table called events. Its ID column was a regular integer, whose largest value is **2,147,483,647**. They reached it. The next row had no possible ID. The site was read-only for almost five hours.

```mermaid
flowchart LR
    A["Integer ID chosen<br/>years earlier"] --> B["Busy table<br/>keeps growing"] --> C["Limit reached"] --> D["No new event<br/>can be saved"] --> E["Fix: bigger type"] --> F["Must rewrite a huge table:<br/>hours, not minutes"]
    classDef good fill:#d8f3e5,stroke:#00915a,color:#06402a
    classDef bad fill:#ffe0dd,stroke:#e6261f,color:#5e110d
    classDef ask fill:#fff0c7,stroke:#d99a00,color:#4d3700
    classDef data fill:#1b2130,stroke:#1b2130,color:#fefefe
    class E good
    class C,D bad
    class A,B ask
    class F data
```

*Figure 3.3: A type chosen years earlier becomes an outage.*

**Why it matters**
- They found the cause within minutes. The *change* took hours, because of the table's size. Data decisions get more expensive every day.
- Their framework had already changed its default to big integers, and the team was already working on this table. They misjudged how fast the space was running out.
- The lesson is wider than "use bigint": **any limit you don't measure will be found by your users.**

## 6. In real code

**SQL (PostgreSQL)**

```sql
CREATE TABLE machine (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,  -- not integer: Basecamp
    customer_id bigint NOT NULL REFERENCES customer (id),         -- no orphan machines
    name        text   NOT NULL,
    UNIQUE (customer_id, name)                 -- same name is fine for another customer
);

CREATE TABLE reading (
    sensor_id   bigint           NOT NULL REFERENCES sensor (id),
    measured_at timestamptz      NOT NULL,
    value       double precision NOT NULL,
    PRIMARY KEY (sensor_id, measured_at)       -- identity AND the index we need
);

CREATE TABLE alert (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    machine_id bigint NOT NULL REFERENCES machine (id),
    status     text   NOT NULL CHECK (status IN ('open', 'closed')),
    closed_at  timestamptz,
    CHECK ((status = 'closed') = (closed_at IS NOT NULL))   -- impossible to disagree
);

-- Take the last spare part: check and change in ONE step
UPDATE spare_part SET stock = stock - 1
WHERE id = 7 AND stock > 0;                    -- 0 rows changed means: sold out

-- All or nothing
BEGIN;
UPDATE alert SET status = 'closed', closed_at = now() WHERE id = 1;
INSERT INTO audit_log (what) VALUES ('alert 1 closed');
COMMIT;
```

**What to notice**
- `PRIMARY KEY (sensor_id, measured_at)` does three jobs: identity, protection from duplicate readings (day 2), and a fast "this sensor, this period".
- The last `CHECK` makes the wrong state impossible. No program, script or tired colleague can create an open alert with a closing date.
- In real projects you often see an **ORM** instead: Entity Framework in .NET, SQLAlchemy in Python. It writes this SQL for you. It's convenient, and you still need to know what it sends, because the database only sees the SQL.

## 7. Look at it live

Take an app you use daily (a food delivery app is perfect). On paper, draw its 6 main tables with their keys. Then ask: what if a restaurant changes a price after I ordered? Does your model survive?

## 8. Hard questions

<details><summary>1. LineSense receives 5,000 readings per second. How many days until a regular integer ID overflows?</summary>

2,147,483,647 / 5,000 = about 429,497 seconds, which is about **5 days**. Calculate this for every fast table. Also ask whether a reading needs its own ID: sensor + time already identifies it.
</details>

<details><summary>2. A colleague adds 9 indexes "to make everything fast". What do you say?</summary>

Each insert now updates 9 more structures, which hurts a table that is mostly written, and it costs memory. Start from the real queries: list the slow and frequent ones, look at their execution plan, and add the few indexes that serve them. Remove unused ones.
</details>

<details><summary>3. You must add a required column to a table with 500 million rows, without downtime. How?</summary>

Expand, migrate, contract. Add it as optional (quick). Release code that writes it for new rows. Fill old rows in small batches, so you don't hold long locks. Check that none are empty. Then make it required. Each step can be stopped or reversed.
</details>

<details><summary>4. Delete a machine, or mark it as deleted?</summary>

Marking (soft delete) keeps history and allows undo, but every query must remember to exclude it, unique names may clash, and it doesn't satisfy a legal request to erase personal data. Often there's a better model: "retired" is a real business state of a machine, with a date. Use real deletion for data you must not keep.
</details>

<details><summary>5. Your code sends an email inside a transaction, then the transaction rolls back. What's wrong, and what's the pattern?</summary>

The email can't be rolled back, so the customer hears about something that never happened. Sending after the commit has the opposite risk: a crash in between loses the email. The **outbox** pattern solves it: in the same transaction, save a row "email to send". A separate worker sends it and marks it done. It may send twice after a crash, so the send should be idempotent if possible.
</details>

**Next:** [Day 4](day-04-state-and-databases.md)
