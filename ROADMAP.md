# Roadmap

"Done when" is the test. If you can't do it without notes, the day isn't done.

## Week 1: how a system works

| Day | Lesson | Real case | Done when you can... |
|---|---|---|---|
| 1 | [The journey of a click](lessons/day-01-journey-of-a-click.md) | Facebook disappears from the internet, 2021 | draw every hop from a click to the database and say what fails at each one |
| 2 | [APIs are contracts](lessons/day-02-apis-are-contracts.md) | Stripe and double charges | explain how to retry a payment safely |
| 3 | [Data modelling and SQL](lessons/day-03-data-modelling-and-sql.md) | Basecamp runs out of numbers, 2018 | design tables for LineSense and justify every key and index |
| 4 | [State, SQL vs NoSQL, consistency](lessons/day-04-state-and-databases.md) | Discord changes database twice | choose a database from the access pattern, not from fashion |
| 5 | [**Exam 1**](exams/exam-1.md) | | score 70% or more |

## Week 2: how to design it well

| Day | Lesson | Real case | Done when you can... |
|---|---|---|---|
| 6 | [Coupling and cohesion](lessons/day-06-coupling-and-cohesion.md) | Ariane 5, 1996 | point at a design and say what will hurt when it changes |
| 7 | [SOLID, ports and adapters](lessons/day-07-solid-and-ports.md) | Netflix swaps a data source | explain which way a dependency should point, and why |
| 8 | [Monolith or microservices](lessons/day-08-monolith-or-microservices.md) | Segment goes back | argue both sides and choose for a given team |
| 9 | [Testing and correctness](lessons/day-09-testing.md) | CrowdStrike, 2024 | say what to test at which level, and what tests can't catch |
| 10 | [**Exam 2**](exams/exam-2.md) | | score 70% or more |

## Week 3: what users touch

| Day | Lesson | Real case | Done when you can... |
|---|---|---|---|
| 11 | [How the browser works](lessons/day-11-how-the-browser-works.md) | GOV.UK removes jQuery | explain what the browser does between HTML and pixels |
| 12 | [Components and UI state](lessons/day-12-components-and-state.md) | Facebook's ghost messages | say where each piece of state should live |
| 13 | [Rendering, speed and good UX](lessons/day-13-rendering-and-ux.md) | The BBC and the 1-second price | choose a rendering strategy and list the states of any screen |
| 14 | [Security](lessons/day-14-security.md) | Capital One, 2019 | trace an attack and name the control that stops each step |
| 15 | [**Exam 3**](exams/exam-3.md) | | score 70% or more |

## Week 4: how it survives production

| Day | Lesson | Real case | Done when you can... |
|---|---|---|---|
| 16 | [Containers, CI/CD, releases](lessons/day-16-shipping.md) | Knight Capital, 2012 | describe a release that can fail without hurting users |
| 17 | [Observability, incidents, backups](lessons/day-17-observability-and-incidents.md) | GitLab deletes its database, 2017 | define an SLO and run an incident on paper |
| 18 | [Scaling and reliability](lessons/day-18-scaling-and-reliability.md) | GitHub: 43 seconds, 24 hours | say what breaks first at 10x and what to do about it |
| 19 | [AI products in production](lessons/day-19-ai-in-production.md) | Air Canada's chatbot, 2024 | turn an LLM demo into a product design |
| | [The PoC playbook](PLAYBOOK.md) | | write a one-page PoC brief with a goal that can fail |
| 20 | [**Final**](exams/final.md) | | design a system and defend it for 45 minutes |

## Fast lane

If you need to be useful in a team quickly, do these six first, then return to day 1:

```mermaid
flowchart LR
    D2["Day 2<br/>APIs"] --> D3["Day 3<br/>Data"] --> D6["Day 6<br/>Coupling"] --> D7["Day 7<br/>SOLID and ports"] --> D9["Day 9<br/>Testing"] --> D16["Day 16<br/>Shipping"]
    classDef who fill:#dce8ff,stroke:#0a5cff,color:#0b2255
    classDef good fill:#d8f3e5,stroke:#00915a,color:#06402a
    classDef ask fill:#fff0c7,stroke:#d99a00,color:#4d3700
    class D2,D3 who
    class D16 good
    class D6,D7,D9 ask
```

These cover most of what comes up in code reviews and design discussions. The normal order gives a stronger base, so use the fast lane only if you need it.

## After the 4 weeks

Pick your weakest exam topic and go deeper with one book. Read it slowly, one chapter a week, and discuss it with Claude here.

- **Data and distributed systems:** *Designing Data-Intensive Applications*, Martin Kleppmann
- **Design:** *A Philosophy of Software Design*, John Ousterhout
- **Production:** *Site Reliability Engineering*, Google ([free online](https://sre.google/books/))
