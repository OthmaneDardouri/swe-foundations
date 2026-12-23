# Day 16: containers, CI/CD and releases

**Big question:** how does a change get from a laptop to users, many times a week, without drama?

## 1. The picture

```mermaid
flowchart LR
    A["Commit"] --> B["CI<br/>build, checks, tests"] --> C["Image<br/>built ONCE"] --> D["Staging<br/>like production"] --> E["Production<br/>1%"] --> F["10%"] --> G["100%"]
    E -.->|"errors rise"| R["Roll back"]
    F -.-> R
    classDef who fill:#dce8ff,stroke:#0a5cff,color:#0b2255
    classDef good fill:#d8f3e5,stroke:#00915a,color:#06402a
    classDef bad fill:#ffe0dd,stroke:#e6261f,color:#5e110d
    classDef ask fill:#fff0c7,stroke:#d99a00,color:#4d3700
    classDef data fill:#1b2130,stroke:#1b2130,color:#fefefe
    class A who
    class G good
    class R bad
    class E,F ask
    class C data
```

*Figure 16.1: One image moves through the stages, and reaches more users only while it stays healthy.*

- **CI, continuous integration:** everyone merges small changes often, and each is checked automatically.
- **CD, continuous delivery:** the main branch can be released at any moment, by a repeatable automatic process.

**Why small and often?** A release with 3 changes that fails has 3 suspects. One with 300 changes has 300, and is scarier, so people release less often, so it grows. Small releases break that spiral.

## 2. Containers

"It works on my machine" means the machines differ: Python version, libraries, settings.

```mermaid
flowchart LR
    subgraph VM["Virtual machines"]
        direction TB
        H1["Hardware"] --> HV["Hypervisor"] --> O1["Full OS + app"]
        HV --> O2["Full OS + app"]
    end
    subgraph CT["Containers"]
        direction TB
        H2["Hardware"] --> OS["One OS kernel"] --> C1["app + its libraries"]
        OS --> C2["app + its libraries"]
    end
    VM ~~~ CT
    classDef good fill:#d8f3e5,stroke:#00915a,color:#06402a
    classDef bad fill:#ffe0dd,stroke:#e6261f,color:#5e110d
    classDef ask fill:#fff0c7,stroke:#d99a00,color:#4d3700
    classDef data fill:#1b2130,stroke:#1b2130,color:#fefefe
    class C1,C2 good
    class O1,O2 bad
    class HV,OS ask
    class H1,H2 data
    style VM fill:none,stroke:#8a93a6
    style CT fill:none,stroke:#8a93a6
```

*Figure 16.2: Virtual machines each carry an operating system. Containers share one.*

A **container** packs the app with everything it needs, and shares the operating system's kernel. It starts in seconds. Like a shipping container: the crane doesn't care what's inside.

- **Image:** the frozen template. **Container:** a running copy of it.
- **Build once, promote the same image.** If you rebuild for production, you didn't test what you ship.
- **Configuration comes from outside** (addresses, secrets), so the same image runs everywhere.
- **Containers are disposable.** Files written inside vanish with them. State goes to a database or storage.

**Kubernetes** runs many containers over many machines: it restarts, scales and replaces them. It's powerful and heavy. For a few services, a managed container service is usually enough.

**Infrastructure as code** (Terraform, Bicep): servers and networks are described in files in Git. You can review, repeat and compare them. The alternative is a server nobody dares to touch.

## 3. Ways to release

| Strategy | How | Good | Price |
|---|---|---|---|
| **Rolling** | replace servers a few at a time | simple, no extra servers | two versions live together |
| **Blue-green** | full new copy, then switch traffic | instant switch back | double resources for a while |
| **Canary** | small share of users first | mistakes hurt few people | needs good monitoring |
| **Feature flag** | code is live but switched off | deploy and release are separate | old flags pile up |

**Deploy is not release.** Deploy puts the code there. Release shows it to users. Separating them removes most of the fear.

> **Stop and predict.** You release a version that renames a database column. In a rolling release, what happens in the first minute?
>
> *Old servers look for the old name and crash, since both versions share one database. Expand, migrate, contract (day 2 and 3): add the new column, support both, then remove the old one in a later release.*

Code rolls back in seconds. **Data doesn't.** That is why database changes are the dangerous part of any release.

## 4. Real case: Knight Capital, 1 August 2012

**Situation.** A large US trading firm updates its order system for a new market programme. In the first 45 minutes of trading it sends over 4 million orders while trying to fill 212 customer orders, and loses over 460 million dollars. Predict: what kind of release mistake does this?

```mermaid
flowchart TB
    A["Old function 'Power Peg'<br/>unused for years,<br/>still in the code"] --> C
    B["New feature REUSES<br/>the old switch"] --> C["New code copied by hand<br/>to 8 servers"]
    C --> D["7 servers: new code"]
    C --> E["1 server: forgotten,<br/>still has old code"]
    E --> F["Switch turned on:<br/>it wakes the OLD function"]
    F --> G["Sends orders endlessly:<br/>its stop counter was<br/>moved years before"]
    H["97 warning emails<br/>before the market opened"] -.->|"nobody acted"| G
    G --> I["Team removes the new code<br/>from the 7 good servers"]
    I --> J["Now all 8 are wrong"]
    classDef who fill:#dce8ff,stroke:#0a5cff,color:#0b2255
    classDef good fill:#d8f3e5,stroke:#00915a,color:#06402a
    classDef bad fill:#ffe0dd,stroke:#e6261f,color:#5e110d
    classDef ask fill:#fff0c7,stroke:#d99a00,color:#4d3700
    class H,I who
    class D good
    class E,F,G,J bad
    class A,B,C ask
```

*Figure 16.3: How a forgotten server and a reused switch cost over 460 million dollars.*

**Why it matters: each step has a boring fix**

| Failure | Boring fix |
|---|---|
| dead code left in place | delete it, Git remembers |
| old switch with a new meaning | never reuse a flag |
| manual copy to 8 servers | automatic deployment |
| nobody checked the 8th | compare versions on all servers |
| emails nobody read | alerts that reach a person and need an answer |
| no emergency stop | a kill switch and a loss limit |
| rolled back in panic | a practised rollback |

Rolling back made it worse because they didn't know **which version was running where**. If you can't answer that, no release is safe.

## 5. In real code

Two files that exist in almost every modern project. They're instructions, not programs: read them as a recipe.

**Dockerfile**

```dockerfile
FROM python:3.13-slim                      # a known starting point, not "whatever's installed"
WORKDIR /app

COPY requirements.txt .                    # dependencies first: they change rarely,
RUN pip install --no-cache-dir -r requirements.txt   # so this slow step is reused

COPY . .                                   # our code last: it changes every day
USER nobody                                # least privilege: not an administrator
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8000"]
```

**GitHub Actions**

```yaml
name: ship
on:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with: { python-version: "3.13" }
      - run: pip install -r requirements.txt
      - run: pytest                        # red here means nothing below runs

  build:
    needs: test                            # the gate
    runs-on: ubuntu-latest
    permissions: { contents: read, packages: write }
    steps:
      - uses: actions/checkout@v4
      - run: echo "${{ secrets.GITHUB_TOKEN }}" | docker login ghcr.io -u ${{ github.actor }} --password-stdin
      - run: docker build -t ghcr.io/acme/linesense:${{ github.sha }} .
      - run: docker push ghcr.io/acme/linesense:${{ github.sha }}
```

**What to notice**
- The order of the `COPY` lines is about speed. Docker reuses every step until something changes, so put what changes most at the end.
- The image is named after the commit (`github.sha`). So "which version is running?" has an exact answer, the one Knight Capital didn't have.
- `needs: test` is one short line, and it's the whole idea of continuous integration.
- The password isn't in the file. It arrives from outside as a secret.
- Azure DevOps pipelines have a different syntax and the same ideas: trigger, steps, gates, secrets.

## 6. Look at it live

Open the **Actions** tab of a public GitHub project, such as [FastAPI's](https://github.com/fastapi/fastapi/actions). Pick a run. What are the steps? How long did it take? What happens if one fails? Then find the project's file in `.github/workflows` and read it as prose.

## 7. Hard questions

<details><summary>1. Canary at 5% shows no errors, so you go to 100% and it breaks. How is that possible?</summary>

The problem depends on load (at 5% the database was fine). Or on time: a memory leak, a nightly job. Or on who was in the 5%: no large customers. Or you measured only errors, not wrong results or slowness. So choose the canary group on purpose, wait through a meaningful period, watch business numbers too, and grow in steps.
</details>

<details><summary>2. Why build the image once, instead of building again from the same commit for production?</summary>

The same commit doesn't guarantee the same result: a dependency may have published a new version an hour ago, or the base image changed. You'd ship something you never tested. Build once, give it an immutable identifier and move that exact one through the stages. Pin dependency versions too.
</details>

<details><summary>3. Tests take 50 minutes. People have started to merge without waiting. What do you do?</summary>

The slow pipeline is now a safety problem. Measure where time goes. Run fast checks first and fail early. Run tests in parallel and cache dependencies. Move slow end-to-end tests to after the merge, before release. Aim for around 10 minutes. Don't start with a rule forbidding it: people route around slow processes.
</details>

<details><summary>4. A release corrupts data for 2 hours before anyone notices. You roll back the code. Are you finished?</summary>

No. The bad data remains, and may have spread to reports, caches and other systems. Stop the damage, find the affected rows (which is why you keep an audit log and timestamps), repair with a reviewed script, or restore from backup into a *separate* place and merge. A full restore would also erase two hours of good data. Then ask why it took two hours to notice.
</details>

<details><summary>5. You inherit a PoC that runs on a data scientist's laptop. List the steps to production, in order, and justify the order.</summary>

(1) Code in Git with a reproducible environment, or nothing else can be trusted. (2) A container and configuration from outside. (3) State moved to a database. (4) Login and permissions, before any real user or data. (5) A few tests on the critical path, then CI. (6) Automatic deployment to a staging environment, then production. (7) Logs, metrics, alerts and tested backups, *before* the first customer. (8) Scaling, only if numbers ask for it. The order follows risk: first be able to repeat it, then not lose or leak anything, then change safely, then grow.
</details>

**Next:** [Day 17](day-17-observability-and-incidents.md)
