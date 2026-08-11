import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-quotation-issue-confirmation-dialog',
  imports: [MatButtonModule, MatDialogModule, MatIconModule],
  templateUrl: './quotation-issue-confirmation-dialog.html',
  styleUrl: './quotation-issue-confirmation-dialog.scss',
})
export class QuotationIssueConfirmationDialog {
}
