# Day 6: coupling and cohesion

**Big question:** why does a small change take one hour in one codebase and two weeks in another?

## 1. The picture

```mermaid
flowchart LR
    subgraph BAD["High coupling, low cohesion"]
        A1["Alerts"] --- B1["Reports"]
        A1 --- C1["Billing"]
        B1 --- C1
        B1 --- D1["Users"]
        A1 --- D1
        C1 --- D1
    end
    subgraph GOOD["Low coupling, high cohesion"]
        A2["Alerts<br/>all alert rules here"] --> I2["small, clear<br/>interface"]
        I2 --> B2["Reports<br/>all report rules here"]
    end
    BAD ~~~ GOOD
    classDef who fill:#dce8ff,stroke:#0a5cff,color:#0b2255
    classDef good fill:#d8f3e5,stroke:#00915a,color:#06402a
    classDef bad fill:#ffe0dd,stroke:#e6261f,color:#5e110d
    class I2 who
    class A2,B2 good
    class A1,B1,C1,D1 bad
    style BAD fill:none,stroke:#8a93a6
    style GOOD fill:none,stroke:#8a93a6
```

*Figure 6.1: The same four concerns, tangled and separated.*

- **Coupling:** how much one part must know about another. Test: "if I change this, what else must change?"
- **Cohesion:** how much the things inside one part belong together. Test: "do they change for the same reason?"

Almost every design principle is a way to get **low coupling and high cohesion**. Software is expensive because it *changes*, so good design means changes stay local.

## 2. Kinds of coupling, worst to best

| Kind | LineSense example | Why it hurts |
|---|---|---|
| Shared database | Reports reads the Alerts tables directly | Alerts can't change its own tables any more |
| Shared mutable data | everyone edits one global "settings" | nobody knows who changed it |
| Hidden order | "call setup before start" | works until someone doesn't know |
| Hidden assumption | "values are always below 100" | breaks silently in a new context |
| Data through an interface | "give me the open alerts for machine 42" | fine: visible, small, stable |

## 3. The famous principles, with their limits

**DRY, don't repeat yourself.** Each piece of *knowledge* has one home. It is about knowledge, not similar-looking text.

```mermaid
flowchart TB
    Q{"Two pieces of code<br/>look the same"} --> R{"Would they always<br/>change together?"}
    R -->|yes| M["Same knowledge:<br/>merge them"]
    R -->|no| K["Coincidence:<br/>leave them apart"]
    classDef good fill:#d8f3e5,stroke:#00915a,color:#06402a
    classDef ask fill:#fff0c7,stroke:#d99a00,color:#4d3700
    class K,M good
    class Q,R ask
```

*Figure 6.2: Merge code that represents the same knowledge, not code that looks alike.*

> **Stop and predict.** "Max 50 characters" is used for machine names and for customer names. One shared rule or two?
>
> *Two. They are equal today by chance. Merge them, and when customers need 100 you'll change machines by accident.*

**KISS, keep it simple.** The simplest thing that solves today's real problem.

**YAGNI, you aren't gonna need it.** Don't build for imagined futures. You usually guess the future wrong, and you pay for the extra code every day.

**The tension.** DRY pushes you to abstract, YAGNI to wait. A useful habit: tolerate the first duplicate, look hard at the third.

**Information hiding.** A good module has a small, simple surface and hides a lot inside. A car: a wheel and two pedals, with an engine hidden behind them. A bad module is a thin wrapper that makes you learn it *and* what's behind it.

**Make wrong states impossible.** If an alert can be `open` and have a `closed_at` date, someone will create one. Model it so it can't exist.

## 4. Real case: Ariane 5, June 1996

**Situation.** The first Ariane 5 leaves its flight path and breaks up about 40 seconds after the start of the flight sequence. The guidance software came from Ariane 4, where it had worked well. Predict: how can proven software fail?

```mermaid
flowchart TB
    A["Code reused from Ariane 4"] --> B["Hidden assumption:<br/>horizontal speed stays small"]
    C["Ariane 5 flies faster<br/>sideways early on"] --> D["Value too large for<br/>a 16-bit number"]
    B --> D
    D --> E["Unprotected conversion:<br/>the guidance computer stops"]
    E --> F["The backup runs the same software:<br/>it fails the same way"]
    F --> G["Rocket gets diagnostic data<br/>and reads it as flight data"]
    G --> H["Full nozzle deflection, break-up"]
    classDef bad fill:#ffe0dd,stroke:#e6261f,color:#5e110d
    classDef ask fill:#fff0c7,stroke:#d99a00,color:#4d3700
    class D,E,F,G,H bad
    class A,B,C ask
```

*Figure 6.3: A hidden assumption travels from Ariane 4 to Ariane 5.*

Two painful details from the inquiry report. The function that failed **had no purpose after lift-off** on Ariane 5; it kept running because of an Ariane 4 requirement. And the engineers had chosen on purpose to leave that variable unprotected, believing it was physically limited, which was true for *Ariane 4*.

**Why it matters**
- The code was correct for its old context. The assumption was not written where the new team would see it. **Reusing code means reusing its assumptions.**
- Redundancy protects against random hardware failure. Two copies of the same bug fail together.
- Realistic tests with Ariane 5's own trajectory would have shown it on the ground.
- Unneeded code isn't harmless. It can still fail.

## 5. In real code

The same feature twice. Look at *who knows what*.

**Python: before**

```python
# reports.py
def weekly_summary(db, machine_id):
    rows = db.execute(
        "SELECT id FROM alert WHERE machine_id = ? AND status IN ('new', 'seen')",
        (machine_id,),
    ).fetchall()
    return f"{len(rows)} open alerts"
```

**Python: after**

```python
# alerts.py: the only file that knows the table, and what "open" means
class Alerts:
    def __init__(self, db):
        self._db = db                       # the underscore says: private

    def count_open(self, machine_id: int) -> int:
        return self._db.execute(
            "SELECT count(*) FROM alert WHERE machine_id = ? AND status IN ('new', 'seen')",
            (machine_id,),
        ).fetchone()[0]

# reports.py: knows only one question it can ask
def weekly_summary(alerts: Alerts, machine_id: int) -> str:
    return f"{alerts.count_open(machine_id)} open alerts"
```

**What to notice**
- Tomorrow someone adds a status `'snoozed'` that also counts as open. Before: search the whole codebase for that list and hope. After: change one line.
- The "after" version is *longer*. Good design often is. You pay a few lines now to keep later changes small.
- `count_open` is a small surface hiding a decision. That's information hiding in one method.

## 6. Look at it live

Open a public project, for example [FastAPI's repository](https://github.com/fastapi/fastapi), and look only at the folder names. What does each one know about? Then open a merged pull request and count the changed files. One idea, many files? That's coupling you can see.

## 7. Hard questions

<details><summary>1. Reports reads the Alerts table directly because "it's faster to build". When is that acceptable?</summary>

In a small system with one team it can be fine at first. The cost: Alerts can no longer change its table safely, and its rules (what "open" means) get copied into Reports. A middle way is a database view or a single function owned by Alerts: still quick, but there is one agreed surface. It becomes unacceptable once different teams own the two parts.
</details>

<details><summary>2. You find a "utils" module with 90 functions, used everywhere. Diagnose it.</summary>

Low cohesion: its only theme is "had no home". High coupling: everything depends on it, so any change is risky. Move each function next to the concept it serves. Keep only truly generic ones, such as text or date helpers. Do it gradually, while touching those areas anyway.
</details>

<details><summary>3. A shared function now has 6 true/false options, each added for one caller. What happened, and what do you do?</summary>

It was merged because of similar text, not shared knowledge, and each caller pulled it in another direction. That is the **wrong abstraction**. Copy it back into each caller, delete the branches each one doesn't use, then look at what is really common. Temporary duplication is cheaper than this.
</details>

<details><summary>4. How would you have made the Ariane assumption impossible to miss? Give three ways.</summary>

In code: check the range at the boundary and define what happens outside it, for example use the limit value and report it, rather than stop. In documentation of the interface: "valid for horizontal bias up to X". In tests: run the new vehicle's trajectory through the old component before accepting it. The strongest is a mix, since documents alone aren't read.
</details>

<details><summary>5. "Good design is always worth it." Attack this statement.</summary>

Design is an investment that pays back when code changes. A script for one analysis, or a prototype to test an idea, may never change, so heavy design is waste. The danger is a prototype that quietly becomes a product. So decide explicitly: "this is disposable until date X or first real customer", then rewrite or harden it.
</details>

**Next:** [Day 7](day-07-solid-and-ports.md)
