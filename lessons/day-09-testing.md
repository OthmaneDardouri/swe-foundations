# Day 9: testing and correctness

**Big question:** how do you change a system you don't fully understand, without fear?

## 1. The picture

```mermaid
flowchart TB
    E["END-TO-END: few<br/>a real browser, the whole system<br/>slow, fragile, very realistic"]
    I["INTEGRATION: some<br/>our code with a real database<br/>finds problems at the borders"]
    U["UNIT: many<br/>one rule, no outside world<br/>milliseconds, exact location of the bug"]
    S["STATIC CHECKS: always on<br/>types, linting<br/>free, find mistakes before running"]
    E --- I --- U --- S
    classDef good fill:#d8f3e5,stroke:#00915a,color:#06402a
    classDef bad fill:#ffe0dd,stroke:#e6261f,color:#5e110d
    classDef ask fill:#fff0c7,stroke:#d99a00,color:#4d3700
    classDef data fill:#1b2130,stroke:#1b2130,color:#fefefe
    class U good
    class E bad
    class I ask
    class S data
```

*Figure 9.1: More realism costs more time per test, so you want fewer tests at the top.*

The higher you go, the more confidence per test, and the more time, cost and random failures. The shape follows from the economics, not from tradition.

**What tests are really for.** Not to prove there are no bugs. They let you **change** code safely and tell you quickly when a promise is broken.

## 2. Test behaviour, not implementation

| Weak test | Strong test |
|---|---|
| "the function calls save once" | "after a hot reading, an open alert exists" |
| breaks when you reorganise code | breaks only when behaviour changes |

A test that fails at every refactor teaches the team to ignore tests.

**Where bugs live: at the edges.** Rule: "alert above 80 degrees".

```mermaid
flowchart LR
    A["79.9<br/>no alert"] --> B["80.0<br/>?"] --> C["80.1<br/>alert"] --> D["missing value<br/>?"] --> E["-999<br/>sensor error code<br/>?"]
    classDef good fill:#d8f3e5,stroke:#00915a,color:#06402a
    classDef ask fill:#fff0c7,stroke:#d99a00,color:#4d3700
    class A,C good
    class B,D,E ask
```

*Figure 9.2: The interesting values sit at the edges of the rule.*

The value of writing this isn't only the test. It forces the question "what *should* happen at exactly 80?", which nobody had asked.

## 3. Fakes, and the gap they leave

Tests replace slow or external parts with a **fake**. The risk: your fake behaves the way you *think* the real thing behaves.

```mermaid
flowchart LR
    T["Our tests"] --> F["Fake email service<br/>accepts everything"]
    P["Production"] --> R["Real email service<br/>rejects long subjects"]
    F -.->|"gap: tests are green,<br/>production fails"| R
    classDef good fill:#d8f3e5,stroke:#00915a,color:#06402a
    classDef bad fill:#ffe0dd,stroke:#e6261f,color:#5e110d
    class F,T good
    class P,R bad
```

*Figure 9.3: The fake says yes where the real service says no.*

Close the gap with a few **contract tests** that check both sides against the same agreement, and with integration tests against the real thing.

> **Stop and predict.** A team has 95% coverage and still ships serious bugs. How?
>
> *Coverage says a line was **executed**, not that its result was **checked**, nor that the right cases were tried. It can show what is untested. It can't show that something is well tested.*

**Flaky tests** pass and fail with no change. Usual causes: time, order, shared data, network. They are worse than no test, because they teach people to press "run again". Fix or remove quickly.

## 4. What tests can't do

Tests check what you thought of. For the rest you need other layers:

```mermaid
flowchart LR
    A["Types and<br/>validation"] --> B["Tests"] --> C["Code review"] --> D["Gradual<br/>release"] --> E["Monitoring"] --> F["Fast<br/>rollback"]
    classDef good fill:#d8f3e5,stroke:#00915a,color:#06402a
    class A,B,C,D,E,F good
```

*Figure 9.4: Layers of protection. Trouble gets through only when all the holes line up.*

Each layer has holes. Trouble gets through only when the holes line up.

**For ML and LLM systems** exact outputs vary, so you test differently: exact tests for everything around the model (parsing, limits, permissions), and **evaluations** on a fixed dataset with a threshold for the model itself. You already know the second half. The first half is what most demos lack.

## 5. Real case: CrowdStrike, 19 July 2024

**Situation.** A security company sends a small content update to its software on Windows computers. Not new code, just new detection data. Millions of machines crash and can't restart. Airlines, hospitals and banks stop. The update had passed validation. Predict: how?

```mermaid
flowchart TB
    A["Definition says:<br/>21 input fields"] --> V["Validator checks against<br/>the definition: OK"]
    B["Real code provides:<br/>20 input fields"] --> I["Interpreter on the machine"]
    T["Earlier tests used a wildcard<br/>in field 21: never really read"] -.-> V
    V --> C["Update sent to<br/>everyone at once"]
    C --> I
    I --> D["Reads field 21,<br/>which doesn't exist"]
    D --> E["Crash inside the core of Windows,<br/>and again at each restart"]
    classDef who fill:#dce8ff,stroke:#0a5cff,color:#0b2255
    classDef bad fill:#ffe0dd,stroke:#e6261f,color:#5e110d
    classDef ask fill:#fff0c7,stroke:#d99a00,color:#4d3700
    class I who
    class C,D,E bad
    class A,B,T,V ask
```

*Figure 9.5: The validator and the running code disagreed about one field.*

**Why it matters**
- The validator and the real code **disagreed about reality**. That is exactly the fake-vs-real gap from section 3.
- The mismatch had been there for months. Earlier updates never used field 21, so nothing failed. *Not failing isn't the same as correct.*
- "It's only data, not code" led to a lighter process. If data can crash the system, treat it like code. The same applies to configuration and to prompts.
- A release to 1% of machines first would have turned a world event into a bad morning. They added staged releases, a check on array limits and more tests afterwards.

## 6. In real code

The rule, then its tests. Read the *tests* first: they're the clearest description of what the system does.

**Python: the rule**

```python
SENSOR_ERROR = -999.0

class BadReading(ValueError):
    """The sensor didn't measure anything we can trust."""

def is_alert(celsius: float | None) -> bool:
    if celsius is None or celsius == SENSOR_ERROR:
        raise BadReading(f"unusable value: {celsius}")
    return celsius > 80
```

**Python: the tests (pytest)**

```python
@pytest.mark.parametrize(
    "celsius, expected",
    [
        (79.9, False),
        (80.0, False),      # exactly at the limit: we asked, and it's NOT an alert
        (80.1, True),
        (140.0, True),      # no upper limit by accident
    ],
)
def test_alert_only_above_80(celsius, expected):
    assert is_alert(celsius) is expected

@pytest.mark.parametrize("broken", [None, -999.0])
def test_broken_sensor_is_never_reported_as_fine(broken):
    with pytest.raises(BadReading):
        is_alert(broken)
```

**What to notice**
- The comment on `80.0` records a *decision*. In a year nobody will remember it, but the test will.
- The easy bug is `-999 > 80` being false, so a dead sensor looks healthy. The second test exists only for that.
- Test names are sentences about behaviour. When one fails, the name alone tells you what broke.

## 7. Look at it live

Open a merged pull request in a well-known project, such as [pytest's](https://github.com/pytest-dev/pytest/pulls?q=is%3Apr+is%3Amerged). Find the checks at the bottom: what ran automatically? Then find a changed test. Can you tell the *behaviour* it protects just from its name?

## 8. Hard questions

<details><summary>1. You inherit 20,000 lines with no tests and must change one rule. What do you do first?</summary>

Don't try to test everything. Write **characterisation tests** around the part you'll touch: they record what the code does *now*, even if it looks odd. Then change the rule and see exactly what else moved. Ask about oddities before "fixing" them, since someone may depend on them. Coverage grows where change happens, which is where it pays.
</details>

<details><summary>2. All unit tests pass, all integration tests pass, and the release fails in production. Name four possible causes.</summary>

Different configuration or secrets. Real data shapes that tests don't have (old rows with empty fields). Volume: a query that is fine on 100 rows. Old and new versions running together during the release. Also permissions, network rules, and external services that behave differently from the fake.
</details>

<details><summary>3. How do you test "the AI assistant writes a good maintenance report"?</summary>

Split it. Deterministic parts get exact tests: valid structure, required fields, machine ID exists, no data from other customers, sensible behaviour on a timeout. Quality gets an evaluation: a fixed set of real cases with expert references, a scoring guide, a threshold that blocks release, and results per category, since an average hides a disaster in one. If an LLM is the judge, check it against human judgement first. Then sample real use, because the fixed set gets old.
</details>

<details><summary>4. A test fails 1 time in 50. The team wants automatic re-runs. Your view?</summary>

As a short-term measure with an owner and a date, fine. As a policy, no: the randomness may be in the *product*. A race condition that appears 1 in 50 in tests appears daily in production. Find the source of randomness first: time, order, shared state, network.
</details>

<details><summary>5. Your manager says tests slow us down. Answer with economics.</summary>

Partly true for the first weeks. A bug found while typing costs minutes; in production it costs an investigation, a fix, a release, lost trust and maybe data repair. The bigger cost is invisible: without tests people avoid touching old code, so every feature takes longer. Then concede something real: don't chase a coverage number. Test the rules that cost money or safety when wrong, plus every bug that reached a customer.
</details>

**Next:** [Exam 2](../exams/exam-2.md)
