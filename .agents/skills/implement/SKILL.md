---
name: implement
description: "Implement a piece of work based on a spec or set of tickets."
---

Implement the work described by the user in the spec or tickets.

If the user passes a ticket reference, fetch it from the issue tracker and state its title before starting. If the reference is ambiguous, ask.

If the work creates or changes UI, before writing it read `docs/arquitetura.md` section 4.4.1 and call the Skill tool with "design-taste-frontend" and "impeccable" (direction and contract). Build with shadcn first, in the Atomic Design levels of section 4.4, and React Bits only when the direction asks for motion.

Call the Skill tool with "tdd" where possible, at pre-agreed seams.

Run typechecking regularly, single test files regularly, and the full test suite once at the end.

Do not run `code-review-spec` here: review is a separate stage (`/gate-qualidade`) with its own history.

Commit your work to the current branch.
