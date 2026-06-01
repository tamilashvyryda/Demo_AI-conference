## ADDED Requirements

### Requirement: Tool node descriptions populate the agent-context narration

Each `Tool` node SHALL carry a `meta.description` field with a short human-readable string describing the tool's capability. The `read-context` beat's streaming side-panel SHALL derive its per-tool line from this description (e.g. "Pantry → 12 staples available" — the tool's description provides the "Pantry" part; the count comes from a per-beat string in the scene file, not from real data).

#### Scenario: Tool nodes carry descriptions

- **WHEN** the universe is read
- **THEN** each Tool node's `meta.description` is a non-empty string (≤ 80 chars) suitable for use in the streaming side-panel; example values: `tool-pantry`: "Pantry inventory"; `tool-calendar`: "Schedule events"; `tool-shopping-list`: "Grocery list"; `tool-budget`: "Weekly budget"

#### Scenario: Tool descriptions are STATIC integration knowledge, not live state

- **WHEN** an integration description is set
- **THEN** it describes WHAT the tool does, not what data is currently in it; per the domain-model rule that graph holds integration knowledge but not state copies (consistent with `review-2-ontology`'s Tool requirement)
