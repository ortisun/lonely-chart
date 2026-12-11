---
title: "Template: a design"
type: template
area: contributing
date: 2026-11-28
summary: "The headings of the specification of one part of the system."
---

# Template: a design

A design specifies one part before or while it is built. Its number is the next one in
`architecture/designs/`. After the build, only its status line and a section on what the build
changed are edited; the page a user reads is a guide page, which links here.

```markdown
---
title: "Design <number>: <the part>"
type: design
area: architecture
number: <number>
status: <drafted | partly-built | built>
date: <the day of the first draft>
summary: "The specification of <the part>."
---

# Design <number>: <the part>

*   **Status:** <Drafted on ...>. <Built on ..., in Build steps ... to ...>.
*   **What works:** <the commands and behaviors that exist, once built>.
*   **Owner's request:** <a link to the brief, and the words of the request>.
*   **The page for a user:** <a link to the guide page>.

## 1. Goals

<Each goal numbered, as "Goal 1", and what is out of scope.>

## 2. Decisions

<Each decision numbered, as "Decision 12", with its reason and the alternative refused.>

## 3. Contracts

<The types, files, commands and messages the part promises, each numbered as "Contract 3".>

## 4. Build steps

<Each step small enough to build and check alone, numbered as "Build step 88".>

## 5. Verifications

<What will be measured to know the part works, numbered as "Verification 52". Each one that is
run becomes a note in `verification/`.>

## 6. Open questions

<Numbered as "Question 53", with who answers each.>

## 7. What the build changed

<Written after the build: where the code differs from the text above, and why.>
```
