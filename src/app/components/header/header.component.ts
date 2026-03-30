import { Component, Output, EventEmitter, OnInit, Input, Inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatDialog, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { User } from '../../models/user.model';
import { CreateExpense } from '../../models/expense.model';

// ── Add Expense Dialog ─────────────────────────────────────────────────────────
@Component({
  selector: 'app-add-expense-dialog',
  standalone: false,
  template: `
    <div class="dialog-container">
      <h2 mat-dialog-title>Add New Expense</h2>
      <mat-dialog-content>
        <form [formGroup]="form" class="expense-form">
          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Amount (₹)</mat-label>
            <input matInput type="number" formControlName="amount" min="1" placeholder="Enter amount" />
            <mat-error *ngIf="form.get('amount')?.hasError('required')">Amount is required</mat-error>
            <mat-error *ngIf="form.get('amount')?.hasError('min')">Amount must be greater than 0</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Reason</mat-label>
            <input matInput formControlName="reason" placeholder="e.g., Groceries, Electricity" />
            <mat-error *ngIf="form.get('reason')?.hasError('required')">Reason is required</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Date</mat-label>
            <input matInput [matDatepicker]="picker" formControlName="date" />
            <mat-datepicker-toggle matSuffix [for]="picker"></mat-datepicker-toggle>
            <mat-datepicker #picker></mat-datepicker>
            <mat-error *ngIf="form.get('date')?.hasError('required')">Date is required</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Paid By</mat-label>
            <mat-select formControlName="paidByUserId" placeholder="Select who paid">
              <mat-option *ngFor="let user of users" [value]="user.id">
                {{ user.name }}
              </mat-option>
            </mat-select>
            <mat-error *ngIf="form.get('paidByUserId')?.hasError('required')">Please select who paid</mat-error>
          </mat-form-field>
        </form>
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-button (click)="cancel()" type="button">Cancel</button>
        <button mat-raised-button color="primary" (click)="submit()" [disabled]="form.invalid" type="button">
          <mat-icon>save</mat-icon> Add Expense
        </button>
      </mat-dialog-actions>
    </div>
  `,
  styles: [`
    .dialog-container {
      min-width: 400px;
      max-width: 500px;
    }

    h2[mat-dialog-title] {
      color: #E0E0FF;
      font-family: 'Sora', sans-serif;
      font-size: 1.5rem;
      margin: 0 0 16px 0;
      padding: 0;
    }

    mat-dialog-content {
      padding: 0 24px;
      margin: 0;
      overflow: visible;
    }

    .expense-form {
      display: flex;
      flex-direction: column;
      gap: 16px;
      padding: 8px 0;
    }

    .full-width {
      width: 100%;
    }

    mat-dialog-actions {
      padding: 16px 24px;
      margin: 0;
      gap: 12px;
    }

    mat-dialog-actions button {
      min-width: 100px;
    }

    ::ng-deep .mat-mdc-dialog-container {
      --mdc-dialog-container-color: #1A1A2E;
      border-radius: 16px;
    }

    ::ng-deep .mat-mdc-form-field {
      margin-bottom: 0;
    }

    ::ng-deep .mat-mdc-text-field-wrapper {
      background: rgba(108, 99, 255, 0.08) !important;
      border-radius: 10px;
    }

    ::ng-deep .mat-mdc-form-field-label,
    ::ng-deep .mat-mdc-floating-label {
      color: rgba(224, 224, 255, 0.7) !important;
    }

    ::ng-deep .mat-mdc-input-element,
    ::ng-deep .mat-mdc-select-value-text {
      color: #E0E0FF !important;
    }

    ::ng-deep .mdc-text-field--outlined .mdc-notched-outline__leading,
    ::ng-deep .mdc-text-field--outlined .mdc-notched-outline__notch,
    ::ng-deep .mdc-text-field--outlined .mdc-notched-outline__trailing {
      border-color: rgba(108, 99, 255, 0.4) !important;
    }

    ::ng-deep .mat-mdc-option {
      color: #E0E0FF !important;
    }

    ::ng-deep .mat-mdc-option:hover {
      background: rgba(108, 99, 255, 0.15) !important;
    }

    ::ng-deep .mat-mdc-select-panel {
      background: #1A1A2E !important;
    }

    mat-error {
      font-size: 0.75rem;
      color: #FF6584;
    }
  `]
})
export class AddExpenseDialogComponent implements OnInit {
  users: User[] = [];
  form: FormGroup;

  constructor(
    private fb: FormBuilder,
    private dialogRef: MatDialogRef<AddExpenseDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { users: User[] }
  ) {
    this.users = data?.users || [];
    this.form = this.fb.group({
      amount: [null, [Validators.required, Validators.min(0.01)]],
      reason: ['', [Validators.required, Validators.minLength(1)]],
      date: [new Date(), Validators.required],
      paidByUserId: [null, Validators.required]
    });
  }

  ngOnInit() {
    // Set default user if available
    if (this.users && this.users.length > 0) {
      this.form.patchValue({ paidByUserId: this.users[0].id });
    }
  }

  cancel() {
    this.dialogRef.close(null);
  }

  submit() {
    if (this.form.valid) {
      const v = this.form.value;
      const d: Date = v.date instanceof Date ? v.date : new Date(v.date);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const result: CreateExpense = {
        amount: v.amount,
        reason: v.reason,
        date: iso,
        paidByUserId: v.paidByUserId
      };
      this.dialogRef.close(result);
    }
  }
}

// ── Header Component ──────────────────────────────────────────────────────────
@Component({
  selector: 'app-header',
  standalone: false,
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss']
})
export class HeaderComponent implements OnInit {
  @Input() users: User[] = [];
  @Output() monthYearChanged = new EventEmitter<{ month: number; year: number }>();
  @Output() expenseAdded = new EventEmitter<CreateExpense>();

  selectedMonth: number;
  selectedYear: number;
  years: number[] = [];
  months = [
    { value: 1, label: 'January' }, { value: 2, label: 'February' },
    { value: 3, label: 'March' }, { value: 4, label: 'April' },
    { value: 5, label: 'May' }, { value: 6, label: 'June' },
    { value: 7, label: 'July' }, { value: 8, label: 'August' },
    { value: 9, label: 'September' }, { value: 10, label: 'October' },
    { value: 11, label: 'November' }, { value: 12, label: 'December' }
  ];

  constructor(private dialog: MatDialog) {
    const now = new Date();
    this.selectedMonth = now.getMonth() + 1;
    this.selectedYear = now.getFullYear();
  }

  ngOnInit() {
    const currentYear = new Date().getFullYear();
    for (let y = currentYear - 3; y <= currentYear + 1; y++) this.years.push(y);
  }

  onMonthYearChange() {
    this.monthYearChanged.emit({ month: this.selectedMonth, year: this.selectedYear });
  }

  openAddDialog() {
    const dialogRef = this.dialog.open(AddExpenseDialogComponent, {
      width: '500px',
      maxWidth: '90vw',
      panelClass: 'dark-dialog',
      disableClose: false,
      autoFocus: true,
      data: { users: this.users }
    });

    dialogRef.afterClosed().subscribe((result: CreateExpense | null) => {
      if (result) this.expenseAdded.emit(result);
    });
  }
}
