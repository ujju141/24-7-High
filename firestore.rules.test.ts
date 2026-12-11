/**
 * Security Rules Specification Verification Suite for 24x7 HIGH
 * Validates the Dirty Dozen attack payloads against firestore.rules invariants.
 */

export interface DirtyDozenCase {
  id: string;
  collectionPath: string;
  operation: 'create' | 'update' | 'get' | 'list' | 'delete';
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
}

export const dirtyDozenCases: DirtyDozenCase[] = [
  {
    id: 'DD-01-role-escalation',
    collectionPath: '/users/cust_123',
    operation: 'create',
    payload: { uid: 'cust_123', displayName: 'Mallory', role: 'SUPER_ADMIN' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02-shadow-field',
    collectionPath: '/orders/ord_1',
    operation: 'create',
    payload: { orderNumber: 'ORD-1', customerId: 'cust_123', discountOverride: 99 },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03-unverified-admin-email',
    collectionPath: '/settings/venue',
    operation: 'update',
    payload: { minimumDrinkingAge: 10 },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04-list-all-orders',
    collectionPath: '/orders',
    operation: 'list',
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05-pii-snooping',
    collectionPath: '/users/victim_uid/private/pii',
    operation: 'get',
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06-terminal-order-tamper',
    collectionPath: '/orders/ord_completed',
    operation: 'update',
    payload: { status: 'Placed', total: 0 },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07-id-poisoning',
    collectionPath: '/beverages/' + 'x'.repeat(200),
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08-timestamp-forgery',
    collectionPath: '/feedback/fb_1',
    operation: 'create',
    payload: { customerId: 'cust_123', createdAt: '2020-01-01T00:00:00Z' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09-menu-price-tamper',
    collectionPath: '/beverages/bev_1',
    operation: 'update',
    payload: { price: 0.01 },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10-audit-delete',
    collectionPath: '/audit_logs/log_1',
    operation: 'delete',
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11-expense-injection',
    collectionPath: '/expenses/exp_1',
    operation: 'create',
    payload: { title: 'Fake', category: 'Rent', amount: 50000 },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12-orphan-reservation',
    collectionPath: '/reservations/res_1',
    operation: 'create',
    payload: { customerId: 'cust_123', tableId: 'nonexistent_table_999' },
    expectedResult: 'PERMISSION_DENIED',
  },
];
