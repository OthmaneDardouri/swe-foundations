# Day 19: AI products in production

**Big question:** the demo impressed everyone. Why is it only 10% of the product?

You know the model side. This lesson connects it to everything from the last 18 days.

## 1. The picture

```mermaid
flowchart TB
    subgraph DEMO["The demo"]
        direction LR
        P["Prompt"] --> L["LLM"] --> O["Text"]
    end
    DEMO ==>|"becomes one box inside the product"| A
    A["Login, tenant,<br/>validated input"] --> J["Job saved<br/>in the database"]
    J --> C["Worker gets context<br/>with the user's rights"]
    C --> M["LLM port<br/>timeout, retry, limits"]
    M --> K{"Output valid?<br/>structure, rules"}
    K -->|"no, tries left"| M
    K -->|"no tries left"| X["Failed, with a<br/>clear message"]
    K -->|yes| S["Saved with rule, prompt<br/>and model versions"]
    S --> H["Person reviews"]
    H --> E["Corrections feed<br/>the evaluations"]
    classDef who fill:#dce8ff,stroke:#0a5cff,color:#0b2255
    classDef good fill:#d8f3e5,stroke:#00915a,color:#06402a
    classDef bad fill:#ffe0dd,stroke:#e6261f,color:#5e110d
    classDef ask fill:#fff0c7,stroke:#d99a00,color:#4d3700
    classDef data fill:#1b2130,stroke:#1b2130,color:#fefefe
    class H,P who
    class E,S good
    class X bad
    class K,M ask
    class J data
    style DEMO fill:none,stroke:#8a93a6
```

*Figure 19.1: The demo is one box in the product.*

**Treat the LLM as a brilliant, slow, expensive contractor who is sometimes confidently wrong.** Everything around it exists because of one of those words.

## 2. Which old lesson solves which new problem?

| LLM property | Lesson | Design |
|---|---|---|
| Takes 5 to 60 seconds | 2, 13, 18 | background job, status, streaming |
| Refresh loses the work | 1, 12 | state in the database, job ID in the URL |
| Provider is down or limits you | 18 | timeout, backoff, circuit breaker, fallback |
| Output isn't valid | 2, 9 | fixed structure, validation, limited retry |
| Model changes or is retired | 7 | port and adapter, pinned version |
| Quality can't be tested exactly | 9 | evaluations with a threshold |
| Untrusted text can give orders | 14 | least privilege, human approval |
| Cost per request | 18 | limits per customer, cache, smaller model |
| "Why did it say that?" | 17 | trace: input, context, versions, output |
| Prompt change breaks things | 16 | prompts versioned, reviewed, released gradually |

**A prompt is code.** It changes behaviour, so it needs Git, review, tests and rollback. Remember CrowdStrike: "it's only content" was the expensive sentence.

## 3. The life of a job

```mermaid
stateDiagram-v2
    [*] --> Queued: saved, user has an ID
    Queued --> Running
    Running --> Checking: LLM answered
    Checking --> NeedsReview: valid
    Checking --> Running: invalid, tries left
    Checking --> Failed: no tries left
    Running --> Failed: timeout
    NeedsReview --> Approved: person agrees
    NeedsReview --> Edited: person corrects
    Edited --> Approved
    Failed --> Queued: retry
    Approved --> [*]
    classDef who fill:#dce8ff,stroke:#0a5cff,color:#0b2255
    classDef good fill:#d8f3e5,stroke:#00915a,color:#06402a
    classDef bad fill:#ffe0dd,stroke:#e6261f,color:#5e110d
    classDef ask fill:#fff0c7,stroke:#d99a00,color:#4d3700
    class NeedsReview,Queued who
    class Approved good
    class Failed bad
    class Checking,Running ask
```

*Figure 19.2: The life of a job. Every change of state is saved.*

Each change of state is saved. The worker can crash at any point and another continues. "Edited" is gold: every correction is a labelled example for your evaluation set.

> **Stop and predict.** The worker crashes *after* the LLM answered but *before* saving. What happens on retry?
>
> *You pay twice and may get a different answer. Usually acceptable, if nothing external has happened yet. If the step also sent an email, you have the outbox problem from day 3.*

## 4. Evaluations as part of the release

```mermaid
flowchart LR
    A["New prompt<br/>or model"] --> B["Exact tests<br/>structure, rules, security"] --> C["Evaluation set<br/>per category"] --> D{"Above<br/>threshold in ALL<br/>categories?"}
    D -->|no| X["Stop"]
    D -->|yes| E["1% of users,<br/>compare"] --> F["Everyone"]
    G["Real failures"] --> C
    classDef good fill:#d8f3e5,stroke:#00915a,color:#06402a
    classDef bad fill:#ffe0dd,stroke:#e6261f,color:#5e110d
    classDef ask fill:#fff0c7,stroke:#d99a00,color:#4d3700
    class E,F good
    class G,X bad
    class D ask
```

*Figure 19.3: A new prompt goes through the same gates as new code.*

- Keep a **held-out** set. If you tune the prompt on the same cases you report, you're overfitting, exactly as with a model.
- If an LLM is the judge, first measure its agreement with human experts, and measure how often humans agree with *each other*. The judge can't be better than that.
- Report the worst category, not only the mean.

## 5. One product, many customers

| Level | Differs by customer | Example |
|---|---|---|
| Configuration | rules, glossary, language | a table per customer |
| Extension | a special step | a plug-in behind a port |
| Fork | separate code | **avoid**: 10 customers become 10 products |

Rules belong in **data with a version**, not in code or hidden in a prompt. Save with each result which rule version, prompt version and model produced it. When a customer asks in June why a March document was changed, you can answer.

## 6. Real case: Air Canada's chatbot, 2024

**Situation.** After a death in the family, a passenger asks an airline's website chatbot about reduced fares. It says he can request the reduction *after* the trip. The real policy, on a page the chatbot linked to, says he can't. The airline refuses the refund. Before a tribunal, it suggests the chatbot is responsible for its own actions. Predict the outcome.

The tribunal ruled for the passenger and ordered the airline to pay about 650 Canadian dollars in damages. A chatbot is part of the company's website; the company is responsible for all of it, and hadn't taken reasonable care that it was accurate. The customer had no reason to know that one part of the site was more reliable than another.

```mermaid
flowchart TB
    A["Two sources of truth:<br/>policy page and chatbot"] --> B["They disagree"] --> C["Customer trusts one"] --> D["Company is responsible"]
    E["Fix 1: answer policy questions<br/>only from the policy text, quote it"] -.-> A
    F["Fix 2: evaluate on policy questions<br/>before each release"] -.-> B
    G["Fix 3: hand refunds<br/>to a person or a fixed rule"] -.-> C
    classDef good fill:#d8f3e5,stroke:#00915a,color:#06402a
    classDef bad fill:#ffe0dd,stroke:#e6261f,color:#5e110d
    class E,F,G good
    class A,B,C,D bad
```

*Figure 19.4: Two sources of truth, and three ways to avoid the conflict.*

**Why it matters**
- It's a small sum and a small-claims decision, not a rule for every country. But the message travelled: *"the AI said it" is not a defence*.
- It is day 3's problem again: **one fact in two places**.
- Citing the source wasn't enough, because the text contradicted it. A link proves nothing unless something checks that they agree.
- Where a mistake creates an obligation (prices, refunds, safety), use fixed rules. Let the LLM explain, not decide.

## 7. In real code

The core of the product diagram: call, check, retry a limited number of times, and save every step.

**Python**

```python
class Correction(BaseModel):                         # the shape we accept, nothing else
    original: str
    corrected: str
    rule_id: str

def numbers(text: str) -> list[str]:
    return sorted(re.findall(r"\d+(?:[.,]\d+)?", text))

def run_job(job, llm, store, rules, attempts=3):
    store.save(job.id, status="running")
    feedback = ""
    for attempt in range(1, attempts + 1):
        try:
            raw = llm.complete(build_prompt(job.sentence, rules, feedback), timeout=30)
            result = Correction.model_validate_json(raw)              # right structure?
            if result.rule_id not in rules.ids:
                raise ValueError(f"unknown rule {result.rule_id}")    # invented a rule?
            if numbers(result.corrected) != numbers(job.sentence):
                raise ValueError("a number changed")                  # changed the meaning?
        except (ValueError, TimeoutError) as error:
            feedback = f"Your last answer was rejected: {error}"
            store.save(job.id, status="running", attempt=attempt, problem=str(error))
            continue
        store.save(job.id, status="needs_review", result=result,
                   model=llm.version, rules=rules.version)            # who produced this?
        return
    store.save(job.id, status="failed")                               # visible, not silent
```

**What to notice**
- About three of these lines are "AI". The rest is weeks 1 to 4.
- The number check is plain code: cheap, exact, and it never gets tired. Use it for everything that *can* be checked exactly, and leave the rest to evaluations and people.
- Success means `needs_review`, not `approved`. The model proposes, a person decides.
- `llm` and `store` come from outside (day 7). In a test, `llm` is a fake that returns broken answers on purpose.
- Because every step is saved, refreshing the page or restarting the server loses nothing that matters.

## 8. Look at it live

Take an AI assistant you use. Find out: what happens if you refresh during an answer? Does it show sources, and do they support the text? How does it behave when it can't know? What would you log to investigate a complaint?

## 9. Hard questions

<details><summary>1. A PoC gives great answers. The team wants to launch in 2 weeks. What are your 5 blocking questions?</summary>

Who can see whose data? What happens on refresh, timeout or provider failure? How do we know it's good, on which cases, judged by whom? What is the worst wrong answer, and who catches it? What does one customer cost per month, and what stops a runaway bill? Then offer a way forward: a two-week launch to one friendly customer with human review is often possible, with these answered at small scale.
</details>

<details><summary>2. An LLM corrects sentences in machine manuals using a set of rules. What is the worst failure and how do you design against it?</summary>

A fluent correction that changes the **meaning** of a safety instruction: a dropped "not", a changed number or unit. It looks better than the original, so a reviewer skims past it. Design: compare numbers, units, negations and warnings before and after with fixed checks; show changes as differences, not only the new text; mark safety passages as "human approval always"; keep the original; name the rule that justifies each change; build an evaluation category just for meaning changes, with a near-zero limit.
</details>

<details><summary>3. The average score rises from 86 to 89 with the new prompt. Ship it?</summary>

Not yet. Look per category: did a critical one get worse? Is 3 points more than the noise? Run it several times and compute an interval for this sample size. Was the prompt tuned on these same cases? Is the judge still in line with humans, or does it prefer longer answers? Check cost and latency. If all is well, release to a small share, with rollback ready.
</details>

<details><summary>4. The provider will retire your model in 60 days. Your product has 12 prompts. Plan.</summary>

This is a migration, not an update. If model calls sit behind a port, the technical switch is small; the work is quality. Run all evaluations on the new model without changes, then fix the prompts that got worse, per category. Run both in parallel on real inputs and compare. Move gradually with rollback, leaving two weeks spare. Tell customers if results may differ. Afterwards add to the calendar: this will happen again.
</details>

<details><summary>5. "Let's make it an agent that does everything itself." Where do you draw the line?</summary>

Ask per action: can it be undone, how costly is a mistake, how often does it happen? Reading and drafting: let it act. Reversible changes: act, log, allow undo. Irreversible or external actions (sending, paying, stopping a machine): a person approves. If the steps are known in advance, a fixed workflow with an LLM in some steps is cheaper, testable and easier to debug than an agent. Use an agent where the path really can't be known. Give autonomy as evaluation evidence grows, not as a starting point.
</details>

**Next:** [Final](../exams/final.md)
