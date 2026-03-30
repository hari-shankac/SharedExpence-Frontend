import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Expense, CreateExpense } from '../models/expense.model';
import { User } from '../models/user.model';
import { TreeYear } from '../models/tree.model';

/**
 * Service for all expense and user API interactions.
 * Communicates with the .NET backend at the configured API base URL.
 */
@Injectable({ providedIn: 'root' })
export class ExpenseService {
    private readonly baseUrl = environment.apiBaseUrl;

    constructor(private http: HttpClient) { }

    /** Get all users (for Paid By dropdown) */
    getUsers(): Observable<User[]> {
        return this.http.get<User[]>(`${this.baseUrl}/users`);
    }

    /** Get all expenses, optionally filtered by date (YYYY-MM-DD) */
    getByDate(date: string): Observable<Expense[]> {
        const params = new HttpParams().set('date', date);
        return this.http.get<Expense[]>(`${this.baseUrl}/expenses`, { params });
    }

    /** Get expenses for a given month and year */
    getByMonth(month: number, year: number): Observable<Expense[]> {
        const params = new HttpParams().set('month', month).set('year', year);
        return this.http.get<Expense[]>(`${this.baseUrl}/expenses`, { params });
    }

    /** Get all expenses (unfiltered) */
    getAll(): Observable<Expense[]> {
        return this.http.get<Expense[]>(`${this.baseUrl}/expenses`);
    }

    /** Get the full hierarchical tree data (Year → Month → Day → Expenses) */
    getTreeData(year?: number): Observable<TreeYear[]> {
        let params = new HttpParams();
        if (year) {
            params = params.set('year', year);
        }
        return this.http.get<TreeYear[]>(`${this.baseUrl}/expenses/tree`, { params });
    }

    /** Add a new expense entry */
    addExpense(expense: CreateExpense): Observable<Expense> {
        return this.http.post<Expense>(`${this.baseUrl}/expenses`, expense);
    }

    /** Delete an expense by ID */
    deleteExpense(id: number): Observable<void> {
        return this.http.delete<void>(`${this.baseUrl}/expenses/${id}`);
    }
}
