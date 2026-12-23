# Day 17: observability, incidents and backups

**Big question:** it's 3 a.m. and something is wrong. How do you know, and what do you do first?

## 1. The picture: three kinds of evidence

```mermaid
flowchart LR
    M["METRICS<br/>numbers over time<br/><b>Is</b> something wrong?"] --> T["TRACES<br/>one request's path<br/><b>Where</b> is it wrong?"] --> L["LOGS<br/>what happened, in detail<br/><b>Why</b> is it wrong?"]
    classDef who fill:#dce8ff,stroke:#0a5cff,color:#0b2255
    classDef ask fill:#fff0c7,stroke:#d99a00,color:#4d3700
    classDef data fill:#1b2130,stroke:#1b2130,color:#fefefe
    class M who
    class T ask
    class L data
```

*Figure 17.1: Three kinds of evidence, and the question each one answers.*

A trace of one slow request:

```mermaid
gantt
    title GET /machines/42 took 1300 ms
    dateFormat x
    axisFormat %s.%L s
    tickInterval 250millisecond
    section App
    check login      :0, 40
    section Database
    load machine     :40, 90
    section AI service
    summary          :90, 1250
    section App again
    build answer     :1250, 1300
```

*Figure 17.2: A trace of one slow request. The cause is visible at once.*

No guessing: the AI summary is the problem.

A **correlation ID** makes this possible: one ID per request, passed through every service and written in every log line. You know the idea from Langfuse traces in LLM apps. It's the same thing for the whole system.

**Good logs** are structured (fields, not sentences), have a level, include the ID, and never contain passwords or personal data.

## 2. What to measure

The **four golden signals** (Google's SRE book): **latency, traffic, errors, saturation** (how full it is).

- Use **percentiles**, not averages. "p99 = 3 s" means 1 in 100 requests is slower than 3 seconds. If a page makes 20 requests, about 1 page in 5 hits a slow one.
- Measure what the **user** feels, not only the CPU.
- Add **business** signals: "readings received per minute". Zero errors and zero readings isn't good news.

## 3. SLOs: how good is good enough?

- **SLI:** what you measure. "Share of dashboard requests answered in under 1 s."
- **SLO:** your target. "99.9% over 30 days."
- **SLA:** the promise in a contract, with penalties. Always looser than the SLO.
- **Error budget:** what's left. 99.9% over 30 days allows about **43 minutes** of failure.

```mermaid
flowchart TB
    B{"Error budget<br/>left?"} -->|"plenty"| F["Release faster,<br/>take risks"]
    B -->|"almost gone"| S["Slow down,<br/>work on reliability"]
    classDef good fill:#d8f3e5,stroke:#00915a,color:#06402a
    classDef bad fill:#ffe0dd,stroke:#e6261f,color:#5e110d
    classDef ask fill:#fff0c7,stroke:#d99a00,color:#4d3700
    class F good
    class S bad
    class B ask
```

*Figure 17.3: The error budget turns an argument into a number.*

**Why not 100%?** Each extra nine costs far more than the last, and the user's own Wi-Fi is worse than that anyway. The budget turns "developers want speed, operations want calm" from a fight into a number.

**Alerts:** wake someone only when a user is affected *and* a human must act now. Everything else is a ticket or a chart. An alert people ignore is worse than none: remember Knight's 97 emails.

## 4. During an incident

```mermaid
flowchart LR
    A["Detect"] --> B["Declare it,<br/>one person leads"] --> C["STOP THE PAIN<br/>roll back, switch off"] --> D["Understand"] --> E["Fix properly"] --> F["Blameless<br/>postmortem"]
    classDef who fill:#dce8ff,stroke:#0a5cff,color:#0b2255
    classDef good fill:#d8f3e5,stroke:#00915a,color:#06402a
    classDef bad fill:#ffe0dd,stroke:#e6261f,color:#5e110d
    class A,B who
    class E,F good
    class C bad
```

*Figure 17.4: The order matters: stop the damage before you look for the cause.*

**Mitigate before you diagnose.** Users don't need to know why. If something was released 10 minutes ago, roll it back first and study it later.

**Blameless** doesn't mean "no responsibility". It means asking "why did this action make sense to a competent person?" If the answer is "he was careless", you learn nothing, and next time people hide the truth.

> **Stop and predict.** "Root cause: engineer typed the wrong command. Action: be more careful." What's wrong?
>
> *It fixes nothing, because humans will always slip. Why could one command do that? Why did both servers look the same? Why was there no confirmation, and no quick recovery?*

## 5. Backups

- **RPO:** how much data can we lose? (Backup every 24 hours means up to 24 hours.)
- **RTO:** how long may recovery take?
- **3-2-1:** three copies, two kinds of storage, one somewhere else.
- **A backup you have never restored is a hope, not a backup.**

## 6. Real case: GitLab, 31 January 2017

**Situation.** Late evening. The database is under heavy load, the standby copy has stopped following, and a tired engineer is trying to repair it. He deletes the standby's data directory to start fresh. A second or two later he sees he's on the **primary**. Around 300 GB is gone. "No problem, we have backups." Predict.

| Safety net | State when needed |
|---|---|
| Standby replica | broken, and already wiped during the repair |
| Daily database dumps | failing: the tool's version didn't match the database. The storage was empty |
| Emails about failed backups | rejected by the mail system, so nobody knew |
| Cloud disk snapshots | not enabled for the database servers |
| Copy made for testing | **existed by luck**: taken by hand about 6 hours earlier |

They recovered from the last one. About 18 hours of downtime, and about 6 hours of database changes lost: thousands of projects and comments, some 700 accounts. Git repositories were safe.

**Why it matters**
- Several safety nets, and none had been *tested*. **Silence isn't success:** alert when a backup does *not* arrive.
- The command didn't cause the disaster by itself. It revealed it. Without that night they'd have found the empty backups on a worse day.
- They worked in the open, with public notes and a public postmortem, and are still remembered with respect for it.

## 7. In real code

How one ID follows a request through every log line, without passing it around by hand.

**Python (FastAPI)**

```python
request_id: ContextVar[str] = ContextVar("request_id", default="-")

class JsonFormatter(logging.Formatter):
    def format(self, record):
        return json.dumps({
            "level": record.levelname,
            "event": record.getMessage(),
            "request_id": request_id.get(),          # added to EVERY line, automatically
            **getattr(record, "fields", {}),
        })

@app.middleware("http")                              # wraps every request
async def trace(request: Request, call_next):
    request_id.set(request.headers.get("X-Request-ID") or uuid4().hex)
    start = time.perf_counter()
    response = await call_next(request)              # the real work happens here
    log.info("request_done", extra={"fields": {
        "path": request.url.path,
        "status": response.status_code,
        "ms": round((time.perf_counter() - start) * 1000),
    }})
    response.headers["X-Request-ID"] = request_id.get()
    return response
```

**What it prints**

```json
{"level": "WARNING", "event": "ai_summary_slow", "request_id": "a91f", "ms": 1160}
{"level": "INFO", "event": "request_done", "request_id": "a91f", "path": "/machines/42", "status": 200, "ms": 1300}
```

**What to notice**
- A person would write "Machine 42 was slow". A machine can search `ms > 1000 AND path = ...`. Structured logs are for the second reader.
- If the caller already sent an ID, we *keep* it. That's how one ID crosses five services.
- The ID goes back in the answer. A customer can tell support "it was a91f", and you find it in seconds.
- **Middleware** is code that wraps every request. Login checks, limits and measurements usually live there. .NET has exactly the same concept.

## 8. Look at it live

Open a public status page, such as [githubstatus.com](https://www.githubstatus.com/history). Choose one incident. Mark the time of detection, mitigation and resolution. What did they tell users, and when? What's missing?

## 9. Hard questions

<details><summary>1. CPU is 95% on all servers. Should it wake someone?</summary>

Not by itself. If users get fast, correct answers, high CPU means you're using what you pay for. Wake someone for the *symptom*: errors or latency. Keep CPU as a chart to explain a symptom, and a daytime ticket if the trend says you'll run out in two weeks.
</details>

<details><summary>2. Your SLO is 99.9% and you depend on an LLM provider offering 99.5%. What now?</summary>

You can't promise more than a hard dependency gives. So make it soft: a second provider, a queue with retries, a saved answer, or a reduced mode where the dashboard works without summaries. Or set separate SLOs: 99.9% for monitoring, 99% for AI summaries. Users and contracts then know the difference.
</details>

<details><summary>3. All metrics are green. A customer says yesterday's data is missing. What did you forget to measure?</summary>

You measured whether the system *answers*, not whether the *result* is right. Add: age of the newest reading per machine, readings received vs expected, jobs that did *not* run. The hardest failures to see are those where nothing happens, so alert on absence.
</details>

<details><summary>4. The manager asks for the name of the person who caused the outage. You wrote the postmortem. What do you say?</summary>

That the document describes roles and decisions, not people, and why: with names, the next person will hide the first ten minutes, which are the most valuable. Then give him what he really needs: what made it possible, what we're changing, who owns each action and by when. If there's a real performance problem, that's a separate, private conversation.
</details>

<details><summary>5. Set RPO and RTO for: sensor readings, maintenance reports, login. Justify each.</summary>

Example. *Readings:* RPO minutes, if machines can keep a local buffer and resend; RTO about 1 hour. *Reports:* RPO near zero, because people wrote them and can't recreate them; RTO a few hours. *Login:* RPO of an hour may be fine, since accounts change rarely; RTO minutes, because everything else depends on it. The point: they differ per type of data, and the business decides, with a price next to each option.
</details>

**Next:** [Day 18](day-18-scaling-and-reliability.md)
