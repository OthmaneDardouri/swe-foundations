# Marking guide: exam 2

> Learner: stop here if you haven't taken the exam.

Partial points are fine. A right choice without a reason earns at most half.

**1 (3).** Coupling = how much one part must know or change with another (1). Cohesion = how much things inside belong together (1). Both examples fit (1).

**2 (3).** Before: rules point to library (1). After: rules own a port, the library adapter points to it (1). States the benefit: rules can be tested or kept when the library changes (1).

**3 (3).** When they represent different knowledge and would change for different reasons (2), with an example (1).

**4 (3).** Coverage counts executed lines, not checked results (1). Missing cases or combinations (1). Real environment differs: data, configuration, fakes (1).

**5 (4).** One piece of knowledge spread around: low cohesion, high coupling (2). Start by giving email content one home and calling it from there, gradually and with tests around it (2).

**6 (4).** Distributed monolith (1). Two causes from: shared database, breaking interface changes, wrong borders, long synchronous chains (1). Way out: backward-compatible changes (expand, migrate, contract), data ownership, or merging services that always change together (2).

**7 (4).** The second step can fail or crash after the first is saved, with no shared transaction (2). Outbox: order and "shipment to request" saved in one transaction, a worker sends it and retries, the receiver is idempotent (2).

**8 (8).**
- Core = checking logic and result model. Ports = LLM, rule store, document reader, result store. Arrows point inward (2).
- Same: process, result format. Varies: rules, provider. Rules as versioned data per customer, not as separate code (2).
- Unit: rule logic and parsing with a fake LLM. Integration: real database and provider adapters. Evaluation set per customer or rule type. Few end-to-end (2).
- A sensible thing not to build, e.g. plug-in system, visual rule editor, own agent framework, with a reason based on present need (2).

**9 (8).**
- For: independent releases, clear ownership (2).
- Against: 12 people, cost of operations, unclear borders after 4 years, slipping releases may come from tests or process (2).
- A recommendation that follows, usually: find why releases slip, build modules and automatic delivery first, split one part if evidence supports it (2).
- Falsifiable evidence, e.g. "if after 3 months modules are clean and teams still block each other's releases" (2).

**Below 28:** repeat the weakest: principles (1 to 3, 5), architecture (6, 7, 9), testing (4, 8).
