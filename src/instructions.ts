// The server's MCP `instructions`, sent ONCE at `initialize` (runMcp's
// `instructions` option). Tool descriptions say what one tool does; this says
// how the expense tools chain — which tool's output feeds which tool's id —
// so a client does not have to infer the flow from ~40 cross-references.
//
// Every claim here is checked against the tool code, and every `concur_*` name
// must be a registered tool (`tests/instructions.test.ts`). Per-call rules
// (confirmation, untrusted text) stay on each tool: a client may drop these.

export const SERVER_INSTRUCTIONS = [
  "SAP Concur expenses for the signed-in employee, through the web app's internal API.",
  "Session: read from the user's signed-in Concur browser tab. When tools fail, run concur_healthcheck; concur_whoami shows the user and when the session expires.",
  'Expense flow:',
  '1. Report: an unsubmitted one from concur_list_reports (reportId), or concur_create_report. Only unsubmitted reports can be edited.',
  '2. Expenses: card transactions, e-receipts and mobile captures wait in concur_list_available_expenses (id; not in the brief view); concur_move_available_expenses_to_report puts them on the report. Or add one with concur_create_expense (type from concur_list_expense_types). Each expenseId comes from concur_get_report.',
  "3. Receipts: concur_upload_receipt takes `path` (local installs only), `inline` base64 (small files) or `blobKey` from concur_upload_slots (the way to a hosted server, which cannot read the user's disk). With reportId + expenseId it attaches at once; otherwise it lands in concur_list_available_receipts (imageId) for concur_attach_receipt. No receipt at all: concur_add_missing_receipt_declaration.",
  '4. Submit: check concur_get_report for exceptions (blocking ones prevent submission), then concur_submit_report, which sends it to the approver; concur_recall_report pulls it back before approval.',
  'Every Concur write asks the user to confirm first. Travel tools never book, change or cancel. concur_graphql_query / concur_graphql_mutation are escape hatches: prefer a dedicated tool.',
].join('\n');
