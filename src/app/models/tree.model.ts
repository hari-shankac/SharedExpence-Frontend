import { Expense } from './expense.model';

export interface TreeExpense {
    id: number;
    amount: number;
    reason: string;
    paidBy: string;
    isDeleted: boolean;
}

export interface TreeDay {
    date: string;        // YYYY-MM-DD
    expenses: TreeExpense[];
}

export interface TreeMonth {
    month: string;       // e.g. "March"
    monthNumber: number;
    days: TreeDay[];
}

export interface TreeYear {
    year: number;
    months: TreeMonth[];
}
