// Itemization documents, trimmed from the verbatim texts in
// docs/api/spend-operations.graphql (GetNewItemizationForm, SaveNewItemization).
// An itemization is created through the same `createExpense` mutation as an
// expense; the web app adds `parentExpenseId` (and the itemization's
// `expenseTypeId`) to `fields` (expense bundle, the itemization save path).

import { FORM_FIELD } from './forms.js';

/** `GetNewItemizationForm`, trimmed to the form fields. */
export const NEW_ITEMIZATION_FORM = `query GetNewItemizationForm(
  $userId: ID!
  $reportId: ID!
  $expenseTypeId: ID!
  $parentExpenseId: ID!
  $contextType: ContextRoleType!
  $showAttendeeField: Boolean! = false
) {
  newExpenseForm(
    dataContext: { reportId: $reportId, expenseTypeId: $expenseTypeId, parentExpenseId: $parentExpenseId }
    userContext: { userId: $userId, contextType: $contextType }
  ) {
    mainForm(showAttendeeField: $showAttendeeField) {
      fields {
        ${FORM_FIELD}
      }
    }
  }
}`;

/** `SaveNewItemization`, trimmed to the new id (+ the web app's recent-type bookkeeping). */
export const SAVE_ITEMIZATION = `mutation SaveNewItemization(
  $userId: ID!
  $reportId: ID!
  $contextRole: ContextRoleType!
  $fields: CreateExpenseFieldsInput!
  $taxFields: [TaxField!] = null
  $expenseTypeId: String!
  $policyId: String!
  $expenseListDetailFormId: String
) {
  createExpense(
    dataContext: {
      reportId: $reportId
      fields: $fields
      taxFields: $taxFields
      expenseListDetailFormId: $expenseListDetailFormId
    }
    userContext: { userId: $userId, contextType: $contextRole }
  ) {
    id
  }
  CDS_addRecentExpenseTypes(policyId: $policyId, expenseTypeId: $expenseTypeId)
}`;
