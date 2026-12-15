import { User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  CURRENCY_OPTIONS,
  CurrencyCode,
  EXPENSE_CATEGORIES,
  ExpenseInput,
  PAYMENT_METHODS,
  UserProfile,
  VALIDATION_LIMITS,
} from '../types/expense';
import { generateVoucherNo, getCurrentMonthKey, getTodayISO, shiftMonthKey } from '../utils/formatters';

function sanitizeExpensePayload(input: ExpenseInput) {
  const amount = Number(input.amount);
  if (!Number.isFinite(amount) || amount <= 0 || amount > VALIDATION_LIMITS.MAX_AMOUNT) {
    throw new Error(`Amount must be between 0.01 and ${VALIDATION_LIMITS.MAX_AMOUNT.toLocaleString()}.`);
  }

  const date = input.date.trim();
  if (!VALIDATION_LIMITS.DATE_PATTERN.test(date)) {
    throw new Error('Date must be in YYYY-MM-DD format.');
  }

  const monthKey = date.slice(0, 7);
  if (!VALIDATION_LIMITS.MONTH_PATTERN.test(monthKey)) {
    throw new Error('Invalid month derived from date.');
  }

  const description = input.description.trim().slice(0, VALIDATION_LIMITS.MAX_DESCRIPTION_LEN);
  if (!description) {
    throw new Error('Description is required.');
  }

  const category = EXPENSE_CATEGORIES.includes(input.category) ? input.category : 'Other';
  const paymentMethod = PAYMENT_METHODS.includes(input.paymentMethod) ? input.paymentMethod : 'Cash';

  const rawVoucher = (input.voucherNo || generateVoucherNo(date))
    .trim()
    .replace(/[^A-Za-z0-9_\-]/g, '-')
    .slice(0, VALIDATION_LIMITS.MAX_VOUCHER_LEN);
  const voucherNo = rawVoucher || generateVoucherNo(date);

  return {
    amount: Math.round(amount * 100) / 100,
    date,
    monthKey,
    description,
    category,
    paymentMethod,
    voucherNo,
  };
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const ref = doc(db, 'users', user.uid);
  const path = `users/${user.uid}`;

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      const currency = CURRENCY_OPTIONS.some((c) => c.code === data.currency)
        ? (data.currency as CurrencyCode)
        : 'BDT';
      return {
        uid: user.uid,
        displayName: String(data.displayName || user.displayName || 'Office Admin'),
        officeName: String(data.officeName || 'Head Office'),
        currency,
      };
    }

    const displayName = (user.displayName || user.email?.split('@')[0] || 'Office Admin')
      .trim()
      .slice(0, VALIDATION_LIMITS.MAX_DISPLAY_NAME_LEN);

    const newProfile = {
      uid: user.uid,
      displayName: displayName || 'Office Admin',
      officeName: 'Head Office',
      currency: 'BDT' as CurrencyCode,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(ref, newProfile);
    return {
      uid: user.uid,
      displayName: newProfile.displayName,
      officeName: newProfile.officeName,
      currency: newProfile.currency,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfile(
  uid: string,
  updates: { displayName: string; officeName: string; currency: CurrencyCode }
): Promise<UserProfile> {
  const ref = doc(db, 'users', uid);
  const path = `users/${uid}`;
  const displayName = updates.displayName.trim().slice(0, VALIDATION_LIMITS.MAX_DISPLAY_NAME_LEN) || 'Office Admin';
  const officeName = updates.officeName.trim().slice(0, VALIDATION_LIMITS.MAX_OFFICE_NAME_LEN) || 'Head Office';
  const currency = CURRENCY_OPTIONS.some((c) => c.code === updates.currency) ? updates.currency : 'BDT';

  try {
    await updateDoc(ref, {
      displayName,
      officeName,
      currency,
      updatedAt: serverTimestamp(),
    });
    return { uid, displayName, officeName, currency };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createExpense(ownerId: string, input: ExpenseInput): Promise<string> {
  const sanitized = sanitizeExpensePayload(input);
  const path = 'expenses';

  try {
    const docRef = await addDoc(collection(db, path), {
      ownerId,
      ...sanitized,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateExpense(expenseId: string, input: ExpenseInput): Promise<void> {
  const sanitized = sanitizeExpensePayload(input);
  const path = `expenses/${expenseId}`;

  try {
    await updateDoc(doc(db, 'expenses', expenseId), {
      ...sanitized,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteExpense(expenseId: string): Promise<void> {
  const path = `expenses/${expenseId}`;

  try {
    await deleteDoc(doc(db, 'expenses', expenseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedSampleExpenses(ownerId: string): Promise<void> {
  const today = getTodayISO();
  const currentMonth = getCurrentMonthKey();
  const prevMonth = shiftMonthKey(currentMonth, -1);
  const batch = writeBatch(db);
  const path = 'expenses';

  const samples: ExpenseInput[] = [
    {
      date: today,
      amount: 3850,
      description: 'A4 printing paper reams, toner cartridge & whiteboard markers',
      category: 'Office Supplies',
      paymentMethod: 'Cash',
      voucherNo: `VCH-${currentMonth.replace('-', '')}-101`,
    },
    {
      date: `${currentMonth}-04`,
      amount: 24500,
      description: 'Monthly broadband internet & electricity utility bill',
      category: 'Utilities & Rent',
      paymentMethod: 'Bank Transfer',
      voucherNo: `VCH-${currentMonth.replace('-', '')}-102`,
    },
    {
      date: `${currentMonth}-08`,
      amount: 1650,
      description: 'Client visit courier & local conveyance reimbursement',
      category: 'Travel & Transport',
      paymentMethod: 'Mobile Banking',
      voucherNo: `VCH-${currentMonth.replace('-', '')}-103`,
    },
    {
      date: `${currentMonth}-11`,
      amount: 2200,
      description: 'Team lunch & tea refreshments for monthly review meeting',
      category: 'Meals & Refreshments',
      paymentMethod: 'Cash',
      voucherNo: `VCH-${currentMonth.replace('-', '')}-104`,
    },
    {
      date: `${prevMonth}-18`,
      amount: 14800,
      description: 'Ergonomic desk chair & USB-C docking station for workstation',
      category: 'Equipment & IT',
      paymentMethod: 'Corporate Card',
      voucherNo: `VCH-${prevMonth.replace('-', '')}-201`,
    },
    {
      date: `${prevMonth}-25`,
      amount: 4500,
      description: 'AC servicing & office printer routine maintenance',
      category: 'Maintenance',
      paymentMethod: 'Cash',
      voucherNo: `VCH-${prevMonth.replace('-', '')}-202`,
    },
  ];

  try {
    for (const item of samples) {
      const ref = doc(collection(db, path));
      const sanitized = sanitizeExpensePayload(item);
      batch.set(ref, {
        ownerId,
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
