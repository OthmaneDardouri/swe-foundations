# Day 7: SOLID, ports and adapters

**Big question:** your database, your LLM provider and your framework will change. How do you stop that from breaking your business rules?

## 1. The picture

```mermaid
flowchart LR
    subgraph OUT1["Things that call us"]
        WEB["Web API"]
        CLI["Scheduled job"]
        TEST["Tests"]
    end
    subgraph CORE["CORE: business rules only"]
        P1(["Port: handle reading"])
        R["When is a reading<br/>an alert?"]
        P2(["Port: save alert"])
        P3(["Port: notify someone"])
    end
    subgraph OUT2["Things we call"]
        PG["PostgreSQL adapter"]
        MAIL["Email adapter"]
        SMS["SMS adapter"]
    end
    WEB --> P1
    CLI --> P1
    TEST --> P1
    P1 --> R
    R --> P2
    R --> P3
    PG -.-> P2
    MAIL -.-> P3
    SMS -.-> P3
    classDef who fill:#dce8ff,stroke:#0a5cff,color:#0b2255
    classDef good fill:#d8f3e5,stroke:#00915a,color:#06402a
    classDef data fill:#1b2130,stroke:#1b2130,color:#fefefe
    class CLI,P1,P2,P3,TEST,WEB who
    class R good
    class MAIL,PG,SMS data
    style OUT1 fill:none,stroke:#8a93a6
    style CORE fill:none,stroke:#8a93a6
    style OUT2 fill:none,stroke:#8a93a6
```

*Figure 7.1: Ports and adapters. Every arrow points towards the business rules.*

**Follow the arrows.** A dotted arrow means "implements". The core knows no database and no email. It defines a **port**: "I need something that can save an alert". The outside provides an **adapter** that fits. This is *hexagonal architecture*, or *ports and adapters*. Think of a wall socket: the house defines the shape, any appliance can plug in.

## 2. SOLID, one example each

| Principle | In plain words | LineSense example |
|---|---|---|
| **S** Single responsibility | one reason to change | "decide if it's an alert" and "send the email" are separate, because different people ask to change them |
| **O** Open/closed | add behaviour without editing what works | a new alert rule is a new piece, not a longer list of ifs |
| **L** Liskov substitution | a replacement must keep the promise | an SMS sender that silently drops long messages breaks "notify" |
| **I** Interface segregation | don't force clients to depend on what they don't use | the dashboard needs "read alerts", not "read, write, delete, export" |
| **D** Dependency inversion | details depend on rules, not rules on details | the core owns the port, PostgreSQL adapts to it |

**D is the one that changes architectures.** Look at which way the arrow points:

```mermaid
flowchart LR
    subgraph BEFORE["Before: rules depend on a detail"]
        A["Alert rules"] --> B["PostgreSQL"]
    end
    subgraph AFTER["After: the detail depends on the rules"]
        C["Alert rules"] --> P(["Port owned by the rules"])
        D["PostgreSQL adapter"] --> P
    end
    BEFORE ~~~ AFTER
    classDef who fill:#dce8ff,stroke:#0a5cff,color:#0b2255
    classDef good fill:#d8f3e5,stroke:#00915a,color:#06402a
    classDef bad fill:#ffe0dd,stroke:#e6261f,color:#5e110d
    classDef data fill:#1b2130,stroke:#1b2130,color:#fefefe
    class P who
    class A,C good
    class B bad
    class D data
    style BEFORE fill:none,stroke:#8a93a6
    style AFTER fill:none,stroke:#8a93a6
```

*Figure 7.2: Dependency inversion: the detail now depends on the rules.*

**Dependency injection** is just the mechanism: instead of building its own database connection, the core *receives* it from outside. A test can then hand it a fake.

## 3. The price

A port costs one more thing to name, read and jump through. If there will only ever be one implementation, and it's easy to test anyway, it's ceremony.

```mermaid
flowchart TB
    Q{"Is it an external system:<br/>database, payment, LLM, email?"}
    Q -->|yes| Y["A port is usually worth it:<br/>you don't control it, it's slow in tests"]
    Q -->|no| N{"Do you have two real<br/>implementations today?"}
    N -->|yes| Y2["A port makes sense"]
    N -->|no| N2["Skip it for now"]
    classDef good fill:#d8f3e5,stroke:#00915a,color:#06402a
    classDef ask fill:#fff0c7,stroke:#d99a00,color:#4d3700
    class Y,Y2 good
    class N,Q ask
```

*Figure 7.3: When a port is worth its price.*

**The leak test.** A port called `run_sql_query` isn't a port. It has PostgreSQL's shape. `find_open_alerts(machine)` speaks the language of the business.

> **Stop and predict.** Your LLM adapter returns the provider's raw response object to the core. What did you lose?
>
> *Everything. The core now knows the provider's format, so changing provider changes the core. The adapter must translate to your own type.*

## 4. Real case: Netflix swaps a data source

**Situation.** A Netflix studio team builds an application whose data sits in several systems, much of it in an old monolith that is being split up. The sources *will* change under them. Predict what design they need.

They put sources behind interfaces, with the business logic in the middle. Then reads from the monolith hit a limit, and they had to move one entity to a newer service that used a different protocol (GraphQL instead of a JSON API). They report that switching reads took **about 2 hours**, because only an adapter changed.

```mermaid
flowchart LR
    L["Business logic<br/>unchanged"] --> P(["Repository port"])
    O["Old adapter<br/>JSON API"] -.-> P
    N["New adapter<br/>GraphQL"] ==> P
    classDef who fill:#dce8ff,stroke:#0a5cff,color:#0b2255
    classDef good fill:#d8f3e5,stroke:#00915a,color:#06402a
    classDef bad fill:#ffe0dd,stroke:#e6261f,color:#5e110d
    classDef data fill:#1b2130,stroke:#1b2130,color:#fefefe
    class P who
    class L good
    class O bad
    class N data
```

*Figure 7.4: Only the adapter changes. The business logic doesn't notice.*

**Why it matters**
- They used it because change was **certain**, not because it's elegant.
- The same design let most tests run without any real source, so they were fast.
- Honest caveat: a swap is quick only if the new source means the same thing. If it has different consistency or missing fields, the port leaks.

## 5. In real code

This is the big diagram as code. .NET first, because it has dependency injection built in and you'll see this shape in almost every .NET project.

**C# (.NET)**

```csharp
// ---- CORE: rules only. No database, no email, no framework ----
public record Reading(long MachineId, double Celsius);
public record Alert(long MachineId, string Message);

public interface IAlertStore { Task SaveAsync(Alert alert); }     // a port
public interface INotifier   { Task NotifyAsync(Alert alert); }   // a port

public class ReadingHandler(IAlertStore store, INotifier notifier)
{
    public async Task HandleAsync(Reading reading)
    {
        if (reading.Celsius <= 80) return;                        // the business rule

        var alert = new Alert(reading.MachineId, $"{reading.Celsius} degrees");
        await store.SaveAsync(alert);
        await notifier.NotifyAsync(alert);
    }
}

// ---- EDGE: Program.cs decides which adapter fits each port ----
builder.Services.AddScoped<IAlertStore, PostgresAlertStore>();
builder.Services.AddScoped<INotifier, EmailNotifier>();           // SMS? change this line
builder.Services.AddScoped<ReadingHandler>();
```

**Python: the test**

```python
class FakeStore:
    def __init__(self):
        self.saved = []

    def save(self, alert):
        self.saved.append(alert)

def test_hot_reading_is_saved():
    store = FakeStore()
    ReadingHandler(store=store, notifier=FakeNotifier()).handle(Reading(42, celsius=85))
    assert store.saved == [Alert(42, "85 degrees")]     # milliseconds, no database
```

**What to notice**
- `ReadingHandler` never says `new PostgresAlertStore()`. It receives something that fits the port. That *is* dependency injection.
- The names of the ports are business words: `SaveAsync(Alert)`, not `RunSql(string)`.
- `Program.cs` is the only place that knows everything. One "dirty" place is fine. Someone has to plug in the cables.
- The Python fake never declares that it implements anything. Python only checks that the method exists; C# checks the interface when it compiles. Same idea, checked at different moments.

## 6. Look at it live

Take one ML or RAG project you have built. Draw it: which box contains the *rules* (what counts as an anomaly, what makes an answer valid)? Which boxes are details (vector store, model provider, web framework)? Draw the arrows as they really are. How many point from rules to details?

## 7. Hard questions

<details><summary>1. "We'll never change database, so the port is useless." Is that right?</summary>

Partly. Changing database is rare, so it's a weak reason alone. The daily benefits are stronger: rules can be tested without a database, and rules can be *read* without SQL in between. If your logic is thin (read a row, return it), there's little to protect and the argument against the port wins.
</details>

<details><summary>2. Single responsibility: does it mean each class does one thing?</summary>

That reading leads to a hundred tiny classes nobody can follow. A better one: one *reason to change*, usually one group of people asking for changes. Report *content* changes when maintenance asks. Report *layout* changes when marketing asks. Separate those two. Don't split "read title" and "read body".
</details>

<details><summary>3. A read-only archive inherits from "storage", and its delete method raises an error. Which principle breaks, and how do you fix it?</summary>

Liskov: code that works with any storage fails with this one. The cause is a promise that is too big (interface segregation). Split it into "can read" and "can write". The archive only offers the first, so the mistake becomes impossible instead of a surprise at runtime.
</details>

<details><summary>4. You hide two LLM providers behind one port. One supports structured output, the other doesn't. What do you do?</summary>

Define the port by what *you* need: "return a valid report object or a clear failure". Each adapter gets there its own way: one uses the native feature, the other parses, validates and retries. Don't reduce to the weakest common features, and don't let the core ask "which provider is this?". Accept that quality differs, so run your evaluations per adapter.
</details>

<details><summary>5. In a code review you see 14 interfaces, each with one implementation, in a 600-line service. Write your comment.</summary>

Something like: "Which of these do we expect to replace, or to fake in tests? I see that for the database and the email sender. For the other 12, calling the class directly would be easier to follow. We can add an interface in minutes when a second implementation appears." It names the cost, asks for the reason and offers a path, with no lecture on principles.
</details>

**Next:** [Day 8](day-08-monolith-or-microservices.md)
