import {
    Component, Input, Output, EventEmitter, OnChanges, SimpleChanges
} from '@angular/core';
import { CommonModule } from '@angular/common';

export interface CalendarDay {
    date: Date;
    isCurrentMonth: boolean;
    hasExpenses: boolean;
    isSelected: boolean;
    isToday: boolean;
}

@Component({
    selector: 'app-calendar',
    standalone: false,
    templateUrl: './calendar.component.html',
    styleUrls: ['./calendar.component.scss']
})
export class CalendarComponent implements OnChanges {
    /** Dates that have at least one expense (YYYY-MM-DD strings) */
    @Input() expenseDates: string[] = [];
    @Input() selectedDate: string | null = null;
    @Input() month: number = new Date().getMonth() + 1;
    @Input() year: number = new Date().getFullYear();

    @Output() dateSelected = new EventEmitter<string>();

    weeks: CalendarDay[][] = [];
    weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    currentMonthLabel = '';

    ngOnChanges(changes: SimpleChanges) {
        this.buildCalendar();
    }

    private buildCalendar() {
        const monthDate = new Date(this.year, this.month - 1, 1);
        this.currentMonthLabel = monthDate.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

        const firstDay = new Date(this.year, this.month - 1, 1).getDay();
        const daysInMonth = new Date(this.year, this.month, 0).getDate();
        const today = new Date();
        const todayStr = this.toISO(today);

        const days: CalendarDay[] = [];

        // Previous month padding
        const prevMonthDays = new Date(this.year, this.month - 1, 0).getDate();
        for (let i = firstDay - 1; i >= 0; i--) {
            const d = new Date(this.year, this.month - 2, prevMonthDays - i);
            days.push(this.makeDay(d, false, todayStr));
        }
        // Current month
        for (let d = 1; d <= daysInMonth; d++) {
            const date = new Date(this.year, this.month - 1, d);
            days.push(this.makeDay(date, true, todayStr));
        }
        // Next month padding
        const remaining = 42 - days.length;
        for (let d = 1; d <= remaining; d++) {
            const date = new Date(this.year, this.month, d);
            days.push(this.makeDay(date, false, todayStr));
        }

        // Split into weeks
        this.weeks = [];
        for (let i = 0; i < days.length; i += 7) {
            this.weeks.push(days.slice(i, i + 7));
        }
    }

    private makeDay(date: Date, isCurrentMonth: boolean, todayStr: string): CalendarDay {
        const iso = this.toISO(date);
        return {
            date,
            isCurrentMonth,
            hasExpenses: this.expenseDates.includes(iso),
            isSelected: this.selectedDate === iso,
            isToday: iso === todayStr
        };
    }

    selectDay(day: CalendarDay) {
        if (!day.isCurrentMonth) return;
        const iso = this.toISO(day.date);
        this.dateSelected.emit(iso);
    }

    private toISO(d: Date): string {
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }
}
