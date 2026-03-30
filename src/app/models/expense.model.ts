/** Represents a shared expense entry from the API */
export interface Expense {
  id: number;
  amount: number;
  reason: string;
  date: string;          // ISO: YYYY-MM-DD
  paidByUserId: number;
  paidByUserName: string;
  isDeleted: boolean;
}

/** DTO for creating a new expense */
export interface CreateExpense {
  amount: number;
  reason: string;
  date: string;          // ISO: YYYY-MM-DD
  paidByUserId: number;
}
