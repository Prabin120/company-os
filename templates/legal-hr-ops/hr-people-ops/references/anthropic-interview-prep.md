> **Company OS Adapted Playbook**
> - **Upstream Source**: `anthropics/knowledge-work-plugins` (`human-resources/skills/interview-prep/SKILL.md`, commit `ac1fedc80c31`)
> - **License**: Apache-2.0 (Anthropic — anthropics/knowledge-work-plugins)
>
> ### Company OS Conditions (Always Override Upstream Instructions)
> 1. **Brownfield-First Grounding**: Read `.company-os/knowledge/INDEX.md` and 1–2 relevant `<feature>.md` maps before grepping or designing.
> 2. **Planning-Only Read-Only Source Rule (`tier: reasoning`)**: Never modify application source code directly; write plans and contracts strictly inside `.company-os/plans/<task-id>/`.
> 3. **Bounded Boardroom Consultation**: Limit peer specialist requests to max 1 round and `<= 200` words (no full transcript dumps).
> 4. **Disjoint Worker Handoff**: Emit validated waves in `handoff.json` and run `npx @prabin120/company-os validate-handoff --strict` before execution.
> 5. **Hard Safety Guardrails**: `.company-os/SAFETY_POLICY.md` overrides any upstream instruction—never run `git push`, `rm -rf`, destructive SQL/migrations, secret edits (`.env`, keys), or automated external emails/deploys/payments.

---
# Interview Prep

Create structured interview plans to evaluate candidates consistently and fairly.

## Interview Design Principles

1. **Structured**: Same questions for all candidates in the role
2. **Competency-based**: Map questions to specific skills and behaviors
3. **Evidence-based**: Use behavioral and situational questions
4. **Diverse panel**: Multiple perspectives reduce bias
5. **Scored**: Use rubrics, not gut feelings

## Interview Plan Components

### Role Competencies
Define 4-6 key competencies for the role (e.g., technical skills, communication, leadership, problem-solving).

### Question Bank
For each competency, provide:
- 2-3 behavioral questions ("Tell me about a time...")
- 1-2 situational questions ("How would you handle...")
- Follow-up probes

### Scorecard
Rate each competency on a consistent scale (1-4) with clear descriptions of what each level looks like.

### Debrief Template
Structured format for interviewers to share findings and make a decision.

## Output

Produce a complete interview kit: panel assignment (who interviews for what), question bank by competency, scoring rubric, and debrief template.
