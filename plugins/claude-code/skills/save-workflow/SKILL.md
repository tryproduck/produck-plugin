---
name: save-workflow
description: Ask to review and save the workflow just finished as a reusable Produck automation
argument-hint: "[what the automation is for]"
disable-model-invocation: true
allowed-tools: mcp__plugin_produck_produck-local__produck_propose_workflow_save, mcp__plugin_produck_produck-local__produck_ask_save
---

Call `mcp__plugin_produck_produck-local__produck_propose_workflow_save` once to nominate the task this session most recently
worked on. The steps come from what Produck captured, so do not restate them. Nomination does not
approve or save the workflow.

Write `intent` as one imperative sentence that reads correctly after "Use when you need to": the
goal, the kind of input it starts from and the result it leaves, general enough that someone with
different inputs recognises their own task. Leave out names, URLs, ids, paths, dates and amounts
from this run. If a description follows, base the intent on it: $ARGUMENTS

Set `scope` to the save you propose: `network` uploads the masked workflow, where this
account's agents can search it; `personal` keeps it for this person only. It is a proposal:
it sets which option the save dialog lists first, and the person chooses.

The call waits for the judge and can take several minutes. Do not call it again
while it runs.

When it returns `awaitingReview`, call `mcp__plugin_produck_produck-local__produck_ask_save` with that `taskId`. Produck shows the
person its own save dialog. Never ask the save question yourself and never choose for the person.
If the call says the person made no choice, leave the task awaiting review, do not ask again in this
turn and do not call save.

Report a save only after `mcp__plugin_produck_produck-local__produck_ask_save` reports one, or if nomination returns an already saved
journey. If the person chose not to save, report that it was not saved. Never claim nomination saved a skill.

If it fails, report the reason it gives and stop; do not retry and do not save anything by other
means. Two reasons need a next step from me:

- "sensitive content or fewer than three tool calls": this task cannot be saved.
- "No captured call of produck_propose_workflow_save matches this nomination" or a connection error:
  Produck is not capturing this session; suggest running `produck doctor`.
