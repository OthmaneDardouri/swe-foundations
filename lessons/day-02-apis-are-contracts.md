# Day 2: APIs are contracts

**Big question:** two programs, written by different people, must work together for years. What do they need to agree on?

## 1. The picture

```mermaid
flowchart LR
    C["Client<br/>dashboard, machine, partner"] -->|"REQUEST<br/>verb + address + data"| API{{"The contract"}}
    API -->|"RESPONSE<br/>status + data"| C
    API --- I["Inside: database, rules, language<br/>the client must never need to know"]
    classDef who fill:#dce8ff,stroke:#0a5cff,color:#0b2255
    classDef ask fill:#fff0c7,stroke:#d99a00,color:#4d3700
    classDef data fill:#1b2130,stroke:#1b2130,color:#fefefe
    class C who
    class API ask
    class I data
```

*Figure 2.1: An API separates what the client may rely on from what it must never know.*

An API is a promise. Everything the client can see is part of it, **including what you never meant to promise**. If you return a list in a certain order for a year, somebody now depends on that order.

## 2. REST in one table

Addresses are **things** (nouns). Verbs say what to do with them.

| Request | Meaning | Changes data? | Safe to repeat? |
|---|---|---|---|
| `GET /machines/42` | read it | no | yes |
| `POST /alerts` | create a new one | yes | **no** |
| `PUT /machines/42` | replace it with this version | yes | yes |
| `PATCH /machines/42` | change some fields | yes | it depends |
| `DELETE /machines/42` | remove it | yes | yes |

**Idempotent** means doing it twice leaves the system in the same state as doing it once. A lift button is idempotent. A vending machine button is not.

> **Stop and predict.** Is "set temperature limit to 80" idempotent? And "raise the limit by 5"?
>
> *The first yes, the second no. When you can, design operations that say the final state, not the change.*

**Status codes tell the client who must act:**

```mermaid
flowchart TB
    S["Status"] --> A["2xx<br/>it worked"]
    S --> B["4xx<br/>your request is wrong:<br/>don't retry unchanged"]
    S --> C["5xx<br/>our side failed:<br/>retrying may help"]
    B --> B1["400 bad data<br/>401 who are you?<br/>403 not allowed<br/>404 not found<br/>409 conflict<br/>429 too many: wait, then retry"]
    C --> C1["500 bug<br/>503 overloaded<br/>504 a dependency was too slow"]
    classDef good fill:#d8f3e5,stroke:#00915a,color:#06402a
    classDef bad fill:#ffe0dd,stroke:#e6261f,color:#5e110d
    classDef ask fill:#fff0c7,stroke:#d99a00,color:#4d3700
    class A good
    class C,C1 bad
    class B,B1 ask
```

*Figure 2.2: Status codes say who has to act: nobody, the client or the server.*

Returning 200 with "error" in the body breaks this. Monitoring, caches and retry logic all think it worked.

## 3. Principles and their reasons

- **Validate at the edge.** Check data the moment it enters. Inside, code can then trust it. Without this, bad data is found weeks later, far from who sent it.
- **Be strict about what you promise.** Document fields, types, limits and errors.
- **Paginate from day one.** "Return all readings" works with 100 rows and kills the server with 100 million.
- **Add, don't change.** Adding an optional field is safe. Renaming or removing one breaks clients. For a breaking change, publish a new version and run both for a while.
- **Don't expose your tables.** If the API mirrors the database, you can't change the database any more.

**Alternatives, briefly.** *GraphQL*: the client picks the fields; good for many different screens, harder to cache and protect. *gRPC*: compact and strictly typed; good between internal services, awkward in browsers. *Webhooks*: the server calls you when something happens; no polling, but you must handle duplicates.

## 4. Real case: Stripe and the double charge

**Situation.** A shop asks to charge 100 euros. The connection drops and no answer arrives. Did the charge happen? Stop and predict: what should the shop do?

```mermaid
sequenceDiagram
    participant S as Shop
    participant P as Payment API
    S->>P: Charge 100, key = abc
    P->>P: Charge done, result saved under abc
    P--xS: The answer is lost
    Note over S: Three possibilities look identical:<br/>never arrived, failed halfway, worked
    S->>P: Charge 100, key = abc (retry)
    P-->>S: Saved result for abc, no second charge
```

*Figure 2.3: A retry with an idempotency key. The answer is lost, the customer is charged once.*

`POST` is not safe to repeat. Stripe lets the client send a unique **idempotency key**. The server saves the first result under that key and returns the same result on every retry. If the same key arrives with different parameters, it returns an error, because that is surely a client bug.

**Why it matters**
- "No answer" doesn't mean "it failed". This uncertainty exists between *any* two computers on a network.
- Only the client knows whether two identical requests are one intention or two. So the client creates the key.
- Stripe also recommends waiting longer between retries (**exponential backoff**) with some randomness (**jitter**), so thousands of clients don't all return at the same second.

## 5. In real code

The server side of a safe retry. The trick is one line: the key column is `PRIMARY KEY`, so the database itself refuses a second insert.

**Python (FastAPI)**

```python
@app.post("/charges", status_code=201)
def create_charge(body: Charge, idempotency_key: str = Header(), db=Depends(get_db)):
    request = body.model_dump_json()
    try:
        with db:                                             # one transaction
            db.execute("INSERT INTO idempotency (key, request) VALUES (?, ?)",
                       (idempotency_key, request))           # fails if key exists
            charge_id = db.execute("INSERT INTO charge (cents) VALUES (?)",
                                   (body.cents,)).lastrowid
            answer = {"charge_id": charge_id, "cents": body.cents}
            db.execute("UPDATE idempotency SET answer = ? WHERE key = ?",
                       (json.dumps(answer), idempotency_key))
            return answer

    except sqlite3.IntegrityError:                           # we've seen this key
        saved = db.execute("SELECT request, answer FROM idempotency WHERE key = ?",
                           (idempotency_key,)).fetchone()
        if saved["request"] != request:
            raise HTTPException(422, "Same key, different request")
        return json.loads(saved["answer"])                   # same answer, no new charge
```

**What to notice**
- It *inserts first* and handles the failure. "Check if the key exists, then insert" would leave a gap where two requests both pass the check.
- The key, the charge and the saved answer are in one transaction. A crash halfway leaves none of them, so a retry is safe.
- This works because the charge is a row in *our* database. If you call an outside payment company, it can't join your transaction: save "pending" first, call them with *their* idempotency key, then save the result.

## 6. Look at it live

Open the public [Stripe API reference](https://docs.stripe.com/api). Pick one resource. Find: its nouns, one idempotent operation, how lists are paginated, and how errors are described. Would you know what to do for each error?

## 7. Hard questions

<details><summary>1. A machine sends a reading, gets a timeout and sends it again. LineSense now has it twice. Give two different fixes.</summary>

(a) An idempotency key per reading, checked by the server. (b) Use natural identity: machine + sensor + timestamp must be unique in the database, so the second insert is recognised as the same. Option (b) is simpler when the data has a natural identity, and it protects you even if a client forgets the key. Payments have no natural identity: two charges of 100 may both be intended.
</details>

<details><summary>2. Two requests with the same idempotency key arrive at the same millisecond. What can go wrong?</summary>

If the server does "check the key, then act", both checks may say "not seen" and both act. That is a **race condition**. The check and the reservation must be one atomic step: for example, insert the key in a column with a unique constraint *before* acting. One insert wins, the other waits or gets a 409.
</details>

<details><summary>3. You need to rename the field "temp" to "temperature_celsius". 30 customers use the API. Plan it.</summary>

Return both fields. Announce it and document the old one as deprecated. Measure who still uses the old one (if you can't see that per customer, add it first). Contact those left. Remove it only in a new version or once usage is zero. This is **expand, migrate, contract**, and you'll see the same pattern for databases.
</details>

<details><summary>4. "Generate report" takes 90 seconds. How should the API look?</summary>

Don't keep the request open: proxies time out and users retry. Accept the job, answer at once with 202 and a job ID. The client asks for `GET /reports/{id}` and gets "running", "failed" or "done", or receives a webhook or live update. The status lives in the database, so refreshing the page loses nothing. Accept an idempotency key too, so a double click doesn't start two reports.
</details>

<details><summary>5. User A asks for a machine that belongs to another customer. 403 or 404?</summary>

Often 404. A 403 confirms that the machine exists, which leaks information between customers. Use 403 when the user is allowed to know the thing exists but not to act on it. Whichever you choose, log the real reason internally or support can't debug it.
</details>

**Next:** [Day 3](day-03-data-modelling-and-sql.md)
