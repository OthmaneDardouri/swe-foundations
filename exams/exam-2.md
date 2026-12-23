# Exam 2: designing it well (days 6 to 9)

**90 minutes. No notes. 40 points. Pass: 28.** One question returns to week 1 on purpose.

## A. Explain (3 points each)

1. Define coupling and cohesion with one example from a kitchen, then one from software.
2. Dependency inversion: draw the arrows before and after, for "invoice rules" and "PDF library".
3. Two functions are identical today. When should you *not* merge them?
4. 100% test coverage and a serious bug in production. Explain how both can be true.

## B. Diagnose (4 points each)

5. Changing the text of an email needed edits in 11 files. What does this say about the design, and where would you start?
6. A company has 9 services. To release one feature, 4 must be released in a precise order on a Friday night. What is this called? Give two causes and a way out.
7. *(Week 1)* The order service writes to its database and then calls the shipping service. Sometimes orders exist with no shipment. Why? Name the pattern that fixes it, and explain how it works.

## C. Decide (8 points each)

8. **The document product.** A team has a working prototype that checks technical documents against writing rules using an LLM. Now three customers want it, each with other rules, and one wants another LLM provider for legal reasons.
   - Draw the core, the ports and the adapters.
   - What is the same for all customers and what varies? Where does the varying part live?
   - What do you test at each level?
   - Name one abstraction you would deliberately *not* build yet, and why.
9. **The debate.** 12 developers, one product, one codebase of 4 years, a release every two weeks that often slips. The new CTO wants microservices. Give the best argument *for*, the best *against*, your recommendation, and the evidence that would prove you wrong.
