import { Component, Input, Output, EventEmitter, OnChanges } from '@angular/core';
import { trigger, transition, style, animate, query, stagger } from '@angular/animations';
import { Expense } from '../../models/expense.model';

@Component({
    selector: 'app-expense-card',
    standalone: false,
    templateUrl: './expense-card.component.html',
    styleUrls: ['./expense-card.component.scss'],
    animations: [
        trigger('listAnimation', [
            transition('* => *', [
                query(':enter', [
                    style({ opacity: 0, transform: 'translateY(24px)' }),
                    stagger('80ms', [
                        animate('350ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
                    ])
                ], { optional: true })
            ])
        ])
    ]
})
export class ExpenseCardComponent implements OnChanges {
    @Input() expenses: Expense[] = [];
    @Input() loading = false;
    @Input() selectedDate: string | null = null;
    @Output() deleteExpense = new EventEmitter<number>();

    skeletons = [1, 2, 3];

    ngOnChanges() { }

    trackByExpenseId(index: number, expense: Expense): number {
        return expense.id;
    }

    onDelete(id: number) {
        this.deleteExpense.emit(id);
    }

    formatDate(dateStr: string): string {
        return new Date(dateStr).toLocaleDateString('en-IN', {
            weekday: 'short', day: 'numeric', month: 'short', year: 'numeric'
        });
    }

    getTotal(): number {
        return this.expenses
            .filter(e => !e.isDeleted)
            .reduce((sum, e) => sum + e.amount, 0);
    }

    getAvatarColor(name: string): string {
        const colors = ['#6C63FF', '#FF6584', '#43D9AD', '#FFB86C', '#FF5555'];
        return colors[name.charCodeAt(0) % colors.length];
    }
}
