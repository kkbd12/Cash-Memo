/**
 * Security Rules Verification Suite (Dirty Dozen Adversarial Tests)
 * Designed for @firebase/rules-unit-testing against Firestore Emulator.
 */

export const DIRTY_DOZEN_CASES = [
  { id: 1, name: 'Unauthenticated expense create', collection: 'expenses', expect: 'PERMISSION_DENIED' },
  { id: 2, name: 'Unverified email expense create', collection: 'expenses', expect: 'PERMISSION_DENIED' },
  { id: 3, name: 'Owner impersonation (ownerId !== auth.uid)', collection: 'expenses', expect: 'PERMISSION_DENIED' },
  { id: 4, name: 'Shadow field injection (isApproved: true)', collection: 'expenses', expect: 'PERMISSION_DENIED' },
  { id: 5, name: 'Negative or overflow amount', collection: 'expenses', expect: 'PERMISSION_DENIED' },
  { id: 6, name: 'Client-spoofed createdAt timestamp', collection: 'expenses', expect: 'PERMISSION_DENIED' },
  { id: 7, name: 'Mismatched monthKey vs date prefix', collection: 'expenses', expect: 'PERMISSION_DENIED' },
  { id: 8, name: 'Oversized description (> 300 chars)', collection: 'expenses', expect: 'PERMISSION_DENIED' },
  { id: 9, name: 'Path ID poisoning (> 128 chars or invalid chars)', collection: 'expenses', expect: 'PERMISSION_DENIED' },
  { id: 10, name: 'Unscoped cross-tenant list query', collection: 'expenses', expect: 'PERMISSION_DENIED' },
  { id: 11, name: 'Immutable ownerId / createdAt mutation on update', collection: 'expenses', expect: 'PERMISSION_DENIED' },
  { id: 12, name: 'User collection enumeration (list /users)', collection: 'users', expect: 'PERMISSION_DENIED' },
] as const;
