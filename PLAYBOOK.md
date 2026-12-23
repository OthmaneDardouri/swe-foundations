# The PoC playbook

**Big question:** you have an idea, a few weeks and two people. How do you find out if it's worth building, without fooling yourself?

Everything else in this course is about building well. This page is about building the *right small thing*, and leading it.

## 1. Know which thing you're making

```mermaid
flowchart LR
    P["PROOF OF CONCEPT<br/>Can it work?<br/>weeks, a few testers"] --> R["PILOT<br/>Does it work here,<br/>for real people?<br/>months, one customer"] --> M["PRODUCT<br/>Can we run it<br/>every day for years?"]
    P -.->|"no"| S["Stop, cheaply"]
    R -.->|"no"| S
    classDef who fill:#dce8ff,stroke:#0a5cff,color:#0b2255
    classDef good fill:#d8f3e5,stroke:#00915a,color:#06402a
    classDef bad fill:#ffe0dd,stroke:#e6261f,color:#5e110d
    classDef ask fill:#fff0c7,stroke:#d99a00,color:#4d3700
    class P who
    class M good
    class S bad
    class R ask
```

*Figure P.1: Three stages, each with its own question and its own way out.*

| | Answers | You may skip | You may never skip |
|---|---|---|---|
| **PoC** | is the riskiest part possible? | nice screens, scale, most features | real data, honest measurement, basic security |
| **Pilot** | do real users get value from it? | many customers, full automation | login, backups, monitoring, a way back |
| **Product** | can we operate and change it? | nothing from this course | everything else |

A **prototype** shows how something would look or feel. An **MVP** is a first *product* that real customers use. People mix these words all the time, so ask: "what decision will this help us make?"

**The most common failure** isn't a PoC that fails. It's a PoC that "went well", proved nothing, and is now running in production.

## 2. Write one page before any code

1. **The question.** One sentence that can turn out to be *false*.
2. **The number.** What result means yes, and what means no? Agree on it *before* you see the results.
3. **The riskiest assumption.** If this is wrong, nothing else matters.
4. **In and out.** The "out" list is the more useful one.
5. **Who decides,** and on which date.
6. **Time and people.** A fixed end date.

> **Stop and predict.** "The PoC will show that AI can help our technicians." What's wrong with this goal?
>
> *It can't fail. "Help" has no measure, so any demo will confirm it. Better: "On 200 real cases, technicians accept at least 80% of the suggestions, and finish in half the time. Below 60%, we stop."*

You know this from research: decide the metric and the threshold before the experiment, or you'll find a metric that says yes.

## 3. Risk first, not easy first

```mermaid
flowchart TB
    A["List what must be true<br/>for this to work"] --> B{"If it's false,<br/>is the idea dead?"}
    B -->|"no"| L["Later"]
    B -->|"yes"| C{"Do we already<br/>know it's true?"}
    C -->|"yes"| L
    C -->|"no"| D["TEST THIS FIRST,<br/>in the cheapest way"]
    classDef who fill:#dce8ff,stroke:#0a5cff,color:#0b2255
    classDef good fill:#d8f3e5,stroke:#00915a,color:#06402a
    classDef ask fill:#fff0c7,stroke:#d99a00,color:#4d3700
    class A who
    class D good
    class B,C ask
```

*Figure P.2: Which assumption to test first.*

Login screens feel like progress, because they always work. If the idea dies in week 1, that's a success: you saved five weeks.

**What to fake.** Fake everything that isn't the question. **Never fake the thing you're testing.** For an AI that reads real documents, invented documents prove nothing. For a ticket shop that must survive a crowd, simulated buyers are the *only* honest way.

## 4. From wishes to numbers

Architecture depends on numbers, and nobody gives them to you. Ask for them, or estimate and say so.

| Ask | Because it decides |
|---|---|
| How many users, and how many at the same moment? | one server or many |
| How much data per day, kept for how long? | the database, and its cost |
| How fast must it answer? | wait for it, or a background job |
| What's the worst mistake it could make? | where tests, rules and people go |
| How long may it be down? | how much you spend on reliability |
| Whose data is it, and where may it live? | hosting, suppliers, contracts |

An example in thirty seconds: 40 machines x 1 reading per second x 86,400 seconds = 3.5 million readings a day. At about 50 bytes each, that's roughly 175 MB a day. One ordinary PostgreSQL handles this easily. **The numbers just removed four technologies from the discussion.**

## 5. A default shape that's hard to regret

```mermaid
flowchart LR
    U["A few testers"] --> UI["Simple screen<br/>ready-made kit"]
    UI --> APP["One app,<br/>clear modules"]
    APP --> CORE["The risky core<br/>your rules, your tests"]
    CORE --> PORT(["Port"])
    PORT --> EXT["LLM, payment,<br/>sensors"]
    APP --> DB[("PostgreSQL")]
    APP --> JOBS["Jobs table<br/>and one worker"]
    JOBS --> CORE
    classDef who fill:#dce8ff,stroke:#0a5cff,color:#0b2255
    classDef good fill:#d8f3e5,stroke:#00915a,color:#06402a
    classDef ask fill:#fff0c7,stroke:#d99a00,color:#4d3700
    classDef data fill:#1b2130,stroke:#1b2130,color:#fefefe
    class PORT,U,UI who
    class APP good
    class CORE ask
    class DB,EXT data
```

*Figure P.3: A default shape for a PoC.*

**Why this shape?** It's fast to build, one person can hold it in their head, and each part can be replaced later. Leave it only for a *reason you can say in one sentence*:

- "It must survive 50,000 people at once": add a waiting room or a queue.
- "One part needs a GPU": move that one part out.
- "The team has run MongoDB for years": use MongoDB.
- "It answers in milliseconds": you don't need the worker.

**Spend care where change is expensive.** Easy to change later: screens, libraries, hosting size. Hard to change later: the shape of the data, public APIs, who can see what. Go fast on the first group and slow down on the second.

**Buy or build?** Build what makes you different. Buy the rest: login, payments, hosting, the model. The price of buying is money and dependence, so keep it behind a port.

## 6. Write decisions down

An **architecture decision record (ADR)** is half a page. It isn't bureaucracy. It's the answer to "why on earth did they do this?" a year from now.

```
Decision:   PostgreSQL for all data
Context:    2 developers, 6 weeks, 3.5 million readings a day
Options:    PostgreSQL, MongoDB, both
Because:    relations and unknown reports; the team knows it
Price:      we must partition readings by month ourselves
Change if:  a query on recent data stays above 1 second after tuning
```

The last two lines are what separates an engineer from a fan. **If you can't name the price, you haven't finished deciding.**

## 7. Lead it

- **Weekly rhythm:** one goal per week, one demo at the end of it, with *real* results, bad ones included.
- **Estimates:** give a range and say what it depends on. "Two to four weeks, depending on the quality of the documents." A single number is heard as a promise.
- **New requests:** don't say yes, don't say no. **Show the price.** "We can add translation. It takes a week, so either the evaluation goes, or the date moves. Which one?" Now the right person decides.
- **Bad news travels first.** Say it the day you know, with options. A surprise in the last week costs more trust than the problem itself.
- **Working with AI coding tools:** they make code cheap, not decisions. You still own the shape, the data, the tests and the security. Read what touches those four.

> **Stop and predict.** In week 2 you discover the documents are scans of bad quality, and accuracy is 55%. The sponsor is happy because the demo looked great. What do you do?
>
> *Tell them this week. Bring the number, the cause and two options: three days to test better text recognition, or limit the PoC to digital documents. Hiding it until week 6 turns a finding into a failure.*

## 8. The decision at the end

```mermaid
flowchart TB
    R["Results against<br/>the number you agreed"] --> Q{"What do<br/>they say?"}
    Q -->|"clearly yes"| P["Pilot"]
    Q -->|"mixed"| L["Limited pilot, with a guard<br/>on the weak point"]
    Q -->|"clearly no"| S["Stop, and write down<br/>what you learned"]
    P --> G["Close the gap list<br/>BEFORE real users"]
    L --> G
    classDef who fill:#dce8ff,stroke:#0a5cff,color:#0b2255
    classDef good fill:#d8f3e5,stroke:#00915a,color:#06402a
    classDef bad fill:#ffe0dd,stroke:#e6261f,color:#5e110d
    classDef ask fill:#fff0c7,stroke:#d99a00,color:#4d3700
    class R who
    class P good
    class S bad
    class G,L,Q ask
```

*Figure P.4: From results to a recommendation.*

**The gap list, from PoC to something people rely on.** Each line is a day of this course:

| Gap | Day |
|---|---|
| Does state survive a refresh and a restart? | 1, 12 |
| What happens when a request arrives twice? | 2 |
| Are there constraints, migrations and tested backups? | 3, 17 |
| Can the parts change separately? | 6, 7 |
| Do tests protect the rules that cost money or safety? | 9 |
| Is every state of the screen handled? | 13 |
| Can one customer ever see another's data? | 14 |
| Is release automatic, and is there a way back? | 16 |
| Will you know it's broken before the customer does? | 17 |
| What breaks first at 10 times the load? | 18 |
| If there's a model: evaluations, limits, a person in charge? | 19 |

Say it clearly to whoever pays: **the PoC is maybe a tenth of the work.** The other nine tenths are this table. Said at the beginning, it's planning. Said at the end, it sounds like an excuse.

## 9. Hard questions

<details><summary>1. The sponsor says: "The PoC works. Put it online for all customers on Monday." Answer in four sentences.</summary>

Start with what was proven, then what wasn't. "It answers our question: writers accept 9 of 10 corrections. It doesn't yet have separate customer data, backups or a way back if a release fails, so on Monday one mistake could show one customer's documents to another. In two weeks we can open it to one friendly customer with those three things in place. Do you want that, or should I plan the full list for everyone?" You didn't say no. You gave the risk, an option and a date.
</details>

<details><summary>2. When is a PoC the wrong tool?</summary>

When you already know it's possible, and the doubt is whether anyone *wants* it: show a clickable prototype or sell it by hand first. When the question can be answered in a day by reading documentation or calling a supplier. And when no result would change the decision: if they'll build it anyway, call it phase one and build it properly.
</details>

<details><summary>3. Your PoC reaches 82% and the target was 85%. The team wants to say "we basically made it".</summary>

Report 82% against 85%. Then add what helps the decision: how uncertain is 82% with this number of cases? Are the failures harmless or serious? Is there a known fix, and what does it cost? Maybe a limited pilot is right. But the person who decides must know the line was missed. If targets bend when they're missed, nobody will believe your next one.
</details>

<details><summary>4. Two developers, six weeks. One wants to spend the first week on pipelines, tests and infrastructure. Right?</summary>

Half right. A day for automatic deployment and one test pays back within the six weeks, since you release every week. A full week, before you know if the idea works, invests in something you may throw away. Order: one day of basics, then the riskiest question. Strengthen things when the answer looks like yes.
</details>

<details><summary>5. How do you estimate the running cost of an AI feature before building it?</summary>

Multiply: users x uses per day x calls per use (including retries and checks) x tokens per call x price per token. Example with invented prices: 200 users x 10 uses x 3 calls x 4,000 tokens = 24 million tokens a day. At 2 euros per million, that's 48 euros a day, about 1,000 a month on working days. Then look at which factor you control: fewer calls, shorter context, a smaller model for easy cases, saved answers. Compare it with the value: if it saves each user an hour a week, it's cheap.
</details>
