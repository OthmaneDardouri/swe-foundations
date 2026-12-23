# Exam 1: how a system works (days 1 to 4)

**90 minutes. No notes. 40 points. Pass: 28.** Answer out loud or in writing. Claude marks it with the guide afterwards.

## A. Explain (3 points each)

1. Draw the path of a request from browser to database and back. For each hop, name one way it can fail and what the user would see.
2. What does "idempotent" mean? Give one operation that is, one that isn't, and turn the second into the first.
3. Why can adding an index make a system slower?
4. A replica is a copy of the database. Why isn't it a backup?

## B. Diagnose (4 points each)

5. LineSense runs on 3 servers. Users are randomly logged out, about two times in three. It started when you went from 1 server to 3. What is it, and what are two possible fixes?
6. The "all alerts" page took 200 ms at launch. A year later it takes 9 seconds. No code has changed. Give the two most likely causes, how to confirm each, and the fix.
7. An operator clicked "Order spare part" once. Two parts arrived. The logs show two identical requests 30 seconds apart. Explain what happened and design the prevention.

## C. Decide (8 points each)

8. **Bike sharing.** An app has 5,000 bikes. Each sends its position every 10 seconds. Users see free bikes near them, unlock one, and pay at the end.
   - Sketch the main entities and their relations.
   - Which data needs strong consistency, and which doesn't? Why?
   - Which database or databases would you start with? What would make you change?
   - Two users unlock the same bike in the same second. What must happen?
9. **Reverse the decision.** A respected colleague proposes: "Put everything in MongoDB, one document per bike with all its positions and trips inside. One read gives us everything." Name what is good about it, find the three biggest problems, and propose an alternative he could accept.
