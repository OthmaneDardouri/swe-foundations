# Exam 3: what users touch (days 11 to 14)

**90 minutes. No notes. 40 points. Pass: 28.** Two questions reach back to earlier weeks.

## A. Explain (3 points each)

1. What happens in the browser between receiving HTML and showing pixels?
2. JavaScript has one main thread. Why can it wait for 100 requests, yet freeze on one calculation?
3. "The screen is a function of the state." What does it mean and what does it prevent?
4. Authentication vs authorisation. Give a bug in each.

## B. Diagnose (4 points each)

5. The header says "5 unread", the list shows 3. After a refresh both say 3. What is the design mistake, and what is the rule that avoids it?
6. A page scores 98 on the developer's laptop, and customers in a factory say it's unusable. Give three reasons and what you would measure.
7. *(Weeks 1 and 2)* A user reports: "I pressed Save, it said Saved, and an hour later my change was gone." Give three different technical explanations, from three different lessons.

## C. Decide (8 points each)

8. **The approval screen.** An AI has corrected 200 sentences of a manual. A technical editor must approve, change or reject each one. It takes days, and sometimes two editors work together.
   - List the pieces of state and where each lives.
   - List all the states of this screen, including the unpleasant ones.
   - How do you prevent two editors from overwriting each other?
   - What do you do so the editor doesn't approve everything without reading?
9. **Think like a defender.** The same product now lets customers upload manuals as PDF, shares results by link, and offers a chat about the document.
   - Draw the trust boundaries.
   - Give the four most serious risks, in order.
   - One control for each, and say what risk remains.
