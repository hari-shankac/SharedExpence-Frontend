import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { catchError, forkJoin, of, finalize } from 'rxjs';
import { ExpenseService } from '../../services/expense.service';
import { Expense, CreateExpense } from '../../models/expense.model';
import { User } from '../../models/user.model';
import { TreeYear } from '../../models/tree.model';

@Component({
    selector: 'app-dashboard',
    standalone: false,
    templateUrl: './dashboard.component.html',
    styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent implements OnInit {
    expenses: Expense[] = [];
    treeData: TreeYear[] = [];
    users: User[] = [];
    expenseDates: string[] = [];
    selectedDate: string | null = null;
    loadingCards = false;

    selectedMonth = new Date().getMonth() + 1;
    selectedYear = new Date().getFullYear();

    constructor(
        private expenseService: ExpenseService,
        private cdr: ChangeDetectorRef
    ) { }

    ngOnInit() {
        this.loadInitialData();
    }

    private loadInitialData() {
        this.loadingCards = true;
        this.expenses = []; // Clear expenses immediately
        const today = new Date();
        const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
        
        forkJoin({
            users: this.expenseService.getUsers().pipe(catchError(err => { console.error('Users error:', err); return of([]); })),
            monthExpenses: this.expenseService.getByMonth(this.selectedMonth, this.selectedYear).pipe(catchError(err => { console.error('Month expenses error:', err); return of([]); })),
            todayExpenses: this.expenseService.getByDate(todayStr).pipe(catchError(err => { console.error('Today expenses error:', err); return of([]); })),
            tree: this.expenseService.getTreeData(this.selectedYear).pipe(catchError(err => { console.error('Tree error:', err); return of([]); }))
        }).pipe(
            finalize(() => {
                this.loadingCards = false;
                this.cdr.detectChanges();
                console.log('Loading complete. Expenses:', this.expenses.length);
            })
        ).subscribe({
            next: ({ users, monthExpenses, todayExpenses, tree }) => {
                console.log('Data received:', { users: users.length, monthExpenses: monthExpenses.length, todayExpenses: todayExpenses.length, tree: tree.length });
                this.users = users;
                this.expenseDates = [...new Set(monthExpenses.map(e => e.date))];
                this.treeData = [...tree];
                
                // If today has expenses, select today and show them
                if (todayExpenses.length > 0) {
                    this.selectedDate = todayStr;
                    this.expenses = [...todayExpenses];
                } else {
                    // Otherwise show all month expenses
                    this.expenses = [...monthExpenses];
                }
                this.cdr.detectChanges();
            },
            error: (err) => {
                console.error('ForkJoin error:', err);
            }
        });
    }

    onDateSelected(date: string) {
        this.selectedDate = date;
        this.loadingCards = true;
        this.expenses = []; // Clear expenses immediately to trigger change detection
        
        this.expenseService.getByDate(date).pipe(
            catchError(err => { console.error('Date selection error:', err); return of([]); }),
            finalize(() => {
                this.loadingCards = false;
                this.cdr.detectChanges();
                console.log('Date selection complete. Expenses:', this.expenses.length);
            })
        ).subscribe({
            next: (expenses) => {
                console.log('Expenses for date:', date, expenses);
                this.expenses = [...expenses];
                this.cdr.detectChanges();
            },
            error: (err) => {
                console.error('Date selection subscription error:', err);
            }
        });
    }

    onMonthYearChanged(ev: { month: number; year: number }) {
        // Check if year changed before updating
        const yearChanged = this.selectedYear !== ev.year;
        
        this.selectedMonth = ev.month;
        this.selectedYear = ev.year;
        this.selectedDate = null;
        this.loadingCards = true;
        this.expenses = []; // Clear expenses immediately
        
        // Only refresh tree if year changed
        if (yearChanged) {
            forkJoin({
                expenses: this.expenseService.getByMonth(ev.month, ev.year).pipe(catchError(err => { console.error('Month expenses error:', err); return of([]); })),
                tree: this.expenseService.getTreeData(ev.year).pipe(catchError(err => { console.error('Tree error:', err); return of([]); }))
            }).pipe(
                finalize(() => {
                    this.loadingCards = false;
                    this.cdr.detectChanges();
                    console.log('Month/Year change complete. Expenses:', this.expenses.length);
                })
            ).subscribe({
                next: ({ expenses, tree }) => {
                    console.log('Month/Year data received:', { expenses: expenses.length, tree: tree.length });
                    this.expenses = [...expenses];
                    this.expenseDates = [...new Set(expenses.map(e => e.date))];
                    this.treeData = [...tree];
                    this.cdr.detectChanges();
                },
                error: (err) => {
                    console.error('Month/Year subscription error:', err);
                }
            });
        } else {
            this.expenseService.getByMonth(ev.month, ev.year).pipe(
                catchError(err => { console.error('Month expenses error:', err); return of([]); }),
                finalize(() => {
                    this.loadingCards = false;
                    this.cdr.detectChanges();
                    console.log('Month change complete. Expenses:', this.expenses.length);
                })
            ).subscribe({
                next: (expenses) => {
                    console.log('Month data received:', expenses.length);
                    this.expenses = [...expenses];
                    this.expenseDates = [...new Set(expenses.map(e => e.date))];
                    this.cdr.detectChanges();
                },
                error: (err) => {
                    console.error('Month subscription error:', err);
                }
            });
        }
    }

    onExpenseAdded(dto: CreateExpense) {
        this.expenseService.addExpense(dto).subscribe(() => this.refresh());
    }

    onDeleteExpense(id: number) {
        this.expenseService.deleteExpense(id).subscribe(() => this.refresh());
    }

    private refresh() {
        this.loadInitialData();
        this.selectedDate = null;
    }
}
