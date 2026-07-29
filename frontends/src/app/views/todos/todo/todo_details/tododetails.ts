import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { TodoService, Todo } from '../../../../services/todo.service';
import { timeout, catchError } from 'rxjs/operators';
import { of } from 'rxjs';

@Component({
  selector: 'app-todo-detail',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="detail-container">
      <button class="back-btn" (click)="goBack()">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
          <path d="M19 12H5M12 19l-7-7 7-7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        Back to Todos
      </button>

      <div *ngIf="isLoading" class="loading">
        <div class="loader"></div>
        <span>Loading todo...</span>
      </div>

      <div class="error-message" *ngIf="errorMessage">
        <span>⚠️ {{ errorMessage }}</span>
      </div>

      <div class="success-message" *ngIf="editSuccessMessage">
        <span>{{ editSuccessMessage }}</span>
      </div>

      <div *ngIf="todo" class="detail-card">
        <div class="detail-header">
          <div class="detail-title-row">
            <h1 class="detail-title">{{ todo.title }}</h1>
            <span class="status-badge" [class.completed]="todo.completed">
              {{ todo.completed ? '✅ Completed' : '⏳ Pending' }}
            </span>
          </div>
        </div>

        <div class="detail-body">
          <div class="detail-section" *ngIf="todo.description">
            <label>Description</label>
            <p class="detail-description">{{ todo.description }}</p>
          </div>

          <div class="detail-meta-grid">
            <div class="meta-item">
              <label>Category</label>
              <span class="meta-value category-pill">{{ getCategoryEmoji(todo.category) }} {{ todo.category || 'Other' | titlecase }}</span>
            </div>

            <div class="meta-item">
              <label>Priority</label>
              <span class="meta-value priority-pill" [style.background]="getPriorityColor(todo.priority)">
                {{ getPriorityEmoji(todo.priority) }} {{ todo.priority || 'Medium' | titlecase }}
              </span>
            </div>

            <div class="meta-item" *ngIf="todo.dueDate">
              <label>Due Date</label>
              <span class="meta-value">📅 {{ todo.dueDate | date:'EEEE, MMMM d, y' }}</span>
            </div>

            <div class="meta-item">
              <label>Created</label>
              <span class="meta-value">🕐 {{ todo.createdAt | date:'medium' }}</span>
            </div>

            <div class="meta-item" *ngIf="todo.updatedAt">
              <label>Updated</label>
              <span class="meta-value">🔄 {{ todo.updatedAt | date:'medium' }}</span>
            </div>

            <div class="meta-item">
              <label>Task ID</label>
              <span class="meta-value id-badge">#{{ todo.id }}</span>
            </div>
          </div>
        </div>

        <div class="detail-actions">
          <button class="action-btn edit-btn" (click)="editTodo()">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            Edit Task
          </button>
          <button class="action-btn toggle-btn" (click)="toggleTodo()">
            {{ todo.completed ? 'Mark as Pending' : 'Mark as Completed' }}
          </button>
          <button class="action-btn delete-btn" (click)="deleteTodo()">Delete Task</button>
        </div>
      </div>
    </div>

    <!-- Confirm Dialog -->
    <div class="confirm-overlay" *ngIf="showConfirmDialog" (click)="onConfirmNo()">
      <div class="confirm-box" (click)="$event.stopPropagation()">
        <div class="confirm-icon-wrap">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#dc2626" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10"/>
            <line x1="12" y1="8" x2="12" y2="12"/>
            <line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
        </div>
        <h3 class="confirm-title">Are you sure?</h3>
        <p class="confirm-message">{{ confirmMessage }}</p>
        <div class="confirm-actions">
          <button class="confirm-btn confirm-btn-cancel" (click)="onConfirmNo()">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            Cancel
          </button>
          <button class="confirm-btn confirm-btn-delete" (click)="onConfirmYes()">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
            Delete
          </button>
        </div>
      </div>
    </div>

    <!-- Edit Dialog -->
    <div class="confirm-overlay" *ngIf="showEditDialog" (click)="cancelEdit()">
      <div class="edit-dialog" (click)="$event.stopPropagation()">
        <div class="confirm-icon-wrap" style="background:linear-gradient(135deg,#dbeafe,#bfdbfe);box-shadow:0 4px 16px rgba(37,99,235,.15)">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#2563eb" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
          </svg>
        </div>
        <h3 class="confirm-title">Edit Task</h3>
        <div class="edit-form">
          <div class="edit-field">
            <label>Title</label>
            <input class="edit-input" [(ngModel)]="editTitle" placeholder="Task title" autofocus />
          </div>
          <div class="edit-field">
            <label>Description</label>
            <textarea class="edit-input edit-textarea" [(ngModel)]="editDescription" placeholder="Task description" rows="3"></textarea>
          </div>
          <div class="edit-row">
            <div class="edit-field">
              <label>Category</label>
              <select class="edit-input" [(ngModel)]="editCategory">
                <option value="work">💼 Work</option>
                <option value="personal">👤 Personal</option>
                <option value="study">📚 Study</option>
                <option value="shopping">🛍️ Shopping</option>
                <option value="health">💪 Health</option>
                <option value="other">📌 Other</option>
              </select>
            </div>
            <div class="edit-field">
              <label>Priority</label>
              <select class="edit-input" [(ngModel)]="editPriority">
                <option value="low">🟢 Low</option>
                <option value="medium">🟡 Medium</option>
                <option value="high">🔴 High</option>
              </select>
            </div>
          </div>
          <div class="edit-field">
            <label>Due Date</label>
            <input type="date" class="edit-input" [(ngModel)]="editDueDate" />
          </div>
        </div>
        <div class="confirm-actions">
          <button class="confirm-btn confirm-btn-cancel" (click)="cancelEdit()">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            Cancel
          </button>
          <button class="confirm-btn confirm-btn-save" [disabled]="!editTitle.trim()" (click)="saveEdit()">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>
            Save
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .detail-container {
      max-width: 800px;
      margin: 0 auto;
      padding: 24px;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: linear-gradient(135deg, #f5f7fa 0%, #eef2f6 100%);
      min-height: 100vh;
    }

    .back-btn {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 20px;
      background: white;
      border: 1px solid #e5e7eb;
      border-radius: 12px;
      cursor: pointer;
      font-size: 14px;
      font-weight: 600;
      color: #4b5563;
      margin-bottom: 24px;
      transition: all 0.2s;
    }

    .back-btn:hover {
      background: #f3f4f6;
      transform: translateX(-4px);
    }

    .loading {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 80px 20px;
      gap: 16px;
      color: #6b7280;
    }

    .loader {
      width: 40px;
      height: 40px;
      border: 3px solid #e5e7eb;
      border-top: 3px solid #667eea;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }

    @keyframes spin { to { transform: rotate(360deg); } }

    .error-message {
      background: #fee2e2;
      border: 1px solid #fecaca;
      border-radius: 12px;
      padding: 16px 20px;
      color: #991b1b;
      font-weight: 500;
    }

    .detail-card {
      background: rgba(255, 255, 255, 0.95);
      border-radius: 20px;
      box-shadow: 0 4px 24px rgba(0, 0, 0, 0.06);
      overflow: hidden;
    }

    .detail-header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      padding: 32px;
      color: white;
    }

    .detail-title-row {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
      flex-wrap: wrap;
    }

    .detail-title {
      margin: 0;
      font-size: 28px;
      font-weight: 700;
      letter-spacing: -0.5px;
      color: white;
    }

    .status-badge {
      padding: 6px 16px;
      border-radius: 40px;
      font-size: 13px;
      font-weight: 600;
      background: rgba(255, 255, 255, 0.2);
      backdrop-filter: blur(10px);
      white-space: nowrap;
    }

    .status-badge.completed {
      background: rgba(34, 197, 94, 0.3);
    }

    .detail-body {
      padding: 32px;
    }

    .detail-section {
      margin-bottom: 24px;
    }

    .detail-section label,
    .meta-item label {
      display: block;
      font-size: 12px;
      font-weight: 600;
      color: #6b7280;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 6px;
    }

    .detail-description {
      font-size: 16px;
      color: #374151;
      line-height: 1.6;
      margin: 0;
      background: #f9fafb;
      padding: 16px;
      border-radius: 12px;
      border: 1px solid #f3f4f6;
    }

    .detail-meta-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 20px;
    }

    .meta-item {
      background: #f9fafb;
      padding: 16px;
      border-radius: 12px;
      border: 1px solid #f3f4f6;
    }

    .meta-value {
      font-size: 15px;
      font-weight: 500;
      color: #1f2937;
    }

    .category-pill,
    .priority-pill,
    .id-badge {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 20px;
      font-size: 13px;
      font-weight: 600;
      color: white;
    }

    .category-pill {
      background: #6366f1;
    }

    .id-badge {
      background: #6b7280;
      font-family: monospace;
    }

    .detail-actions {
      display: flex;
      gap: 12px;
      padding: 24px 32px;
      border-top: 1px solid #f3f4f6;
    }

    .action-btn {
      padding: 12px 24px;
      border: none;
      border-radius: 12px;
      cursor: pointer;
      font-size: 14px;
      font-weight: 600;
      transition: all 0.2s;
    }

    .toggle-btn {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
    }

    .toggle-btn:hover {
      transform: translateY(-2px);
      box-shadow: 0 4px 16px rgba(102, 126, 234, 0.3);
    }

    .delete-btn {
      background: #fee2e2;
      color: #dc2626;
    }

    .delete-btn:hover {
      background: #fecaca;
    }

    .edit-btn {
      background: linear-gradient(135deg, #3b82f6, #2563eb);
      color: white;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .edit-btn:hover {
      transform: translateY(-2px);
      box-shadow: 0 4px 16px rgba(59, 130, 246, 0.3);
    }

    .success-message {
      background: #dcfce7;
      border: 1px solid #bbf7d0;
      border-radius: 12px;
      padding: 16px 20px;
      color: #166534;
      font-weight: 500;
      margin-bottom: 16px;
    }

    .edit-input {
      width: 100%;
      padding: 10px 14px;
      border: 1.5px solid #e5e7eb;
      border-radius: 10px;
      font-size: 14px;
      font-weight: 500;
      color: #1f2937;
      outline: none;
      transition: border-color 0.2s;
      box-sizing: border-box;
      font-family: inherit;
    }

    .edit-input:focus {
      border-color: #667eea;
    }

    .edit-textarea {
      resize: vertical;
      min-height: 60px;
    }

    .edit-dialog {
      background: white;
      border-radius: 20px;
      width: 95%;
      max-width: 480px;
      padding: 32px;
      text-align: center;
      box-shadow: 0 25px 60px rgba(0,0,0,.2);
      border: 1px solid #e5e7eb;
    }

    .edit-form {
      text-align: left;
      margin-bottom: 24px;
    }

    .edit-field {
      margin-bottom: 14px;
    }

    .edit-field label {
      display: block;
      font-size: 12px;
      font-weight: 600;
      color: #6b7280;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 6px;
    }

    .edit-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }

    .confirm-btn-save {
      background: linear-gradient(135deg, #667eea, #764ba2);
      color: white;
      box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
    }

    .confirm-btn-save:hover {
      box-shadow: 0 6px 20px rgba(102, 126, 234, 0.4);
    }

    .confirm-btn-save:disabled {
      opacity: 0.5;
      cursor: not-allowed;
      transform: none;
      box-shadow: none;
    }

    @media (max-width: 640px) {
      .detail-container { padding: 16px; }
      .detail-header { padding: 24px; }
      .detail-body { padding: 24px; }
      .detail-actions { flex-direction: column; padding: 20px 24px; }
      .action-btn { width: 100%; text-align: center; }
      .detail-title-row { flex-direction: column; }
    }

    .confirm-overlay{
      position:fixed;top:0;left:0;right:0;bottom:0;z-index:200;
      background:rgba(15,23,42,.5);backdrop-filter:blur(8px);
      display:flex;align-items:center;justify-content:center;
      animation:fadeIn .2s ease;
    }
    .confirm-box{
      background:white;border-radius:20px;width:95%;max-width:400px;
      padding:32px;text-align:center;box-shadow:0 25px 60px rgba(0,0,0,.2);
      border:1px solid #e5e7eb;
    }
    .confirm-icon-wrap{
      width:64px;height:64px;border-radius:50%;background:linear-gradient(135deg,#fee2e2,#fecaca);
      display:flex;align-items:center;justify-content:center;margin:0 auto 16px;
      box-shadow:0 4px 16px rgba(220,38,38,.15);
    }
    .confirm-title{font-size:20px;font-weight:800;color:#1f2937;margin-bottom:8px}
    .confirm-message{font-size:14px;color:#6b7280;margin-bottom:28px;line-height:1.5}
    .confirm-actions{display:flex;gap:12px;justify-content:center}
    .confirm-btn{
      display:inline-flex;align-items:center;gap:8px;padding:12px 24px;
      border:none;border-radius:12px;font-size:14px;font-weight:600;
      cursor:pointer;transition:all 0.2s;
    }
    .confirm-btn:hover{transform:translateY(-2px)}
    .confirm-btn:active{transform:translateY(0)}
    .confirm-btn-cancel{
      background:white;color:#4b5563;border:1.5px solid #e5e7eb;
    }
    .confirm-btn-cancel:hover{border-color:#9ca3af;background:#f9fafb}
    .confirm-btn-delete{
      background:linear-gradient(135deg,#dc2626,#ef4444);color:#fff;
      box-shadow:0 4px 12px rgba(220,38,38,.3);
    }
    .confirm-btn-delete:hover{box-shadow:0 6px 20px rgba(220,38,38,.4)}

    @keyframes fadeIn{from{opacity:0}to{opacity:1}}
  `]
})
export class TodoDetailComponent implements OnInit {
  todo: Todo | null = null;
  isLoading = true;
  errorMessage = '';
  showConfirmDialog = false;
  confirmMessage = '';
  confirmResolve: ((result: boolean) => void) | null = null;
  showEditDialog = false;
  editTitle = '';
  editDescription = '';
  editCategory = 'other';
  editPriority: 'low' | 'medium' | 'high' = 'medium';
  editDueDate = '';
  editSuccessMessage = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private todoService: TodoService,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit() {
    const nav = this.router.lastSuccessfulNavigation ? this.router.lastSuccessfulNavigation() : null;
    const state = nav?.extras?.state;
    if (state?.['todo']) {
      this.todo = state['todo'];
      this.isLoading = false;
      return;
    }
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (id) {
      this.loadTodo(id);
    } else {
      this.errorMessage = 'Invalid todo ID.';
      this.isLoading = false;
    }
  }

  loadTodo(id: number) {
    this.isLoading = true;
    this.errorMessage = '';
    this.todoService.getTodoById(id).pipe(
      timeout(10000),
      catchError((err) => {
        console.error('Failed to load todo details:', err);
        this.errorMessage = err.status === 401 || err.status === 403
          ? 'Session expired. Please log in again.'
          : err.error?.message || 'Failed to load todo details.';
        this.isLoading = false;
        this.cdr.detectChanges();
        return of(null);
      })
    ).subscribe({
      next: (data) => {
        this.todo = data;
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Failed to load todo:', err);
        this.errorMessage = 'Failed to load todo details.';
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  goBack() {
    this.router.navigate(['/todos']);
  }

  toggleTodo() {
    if (!this.todo) return;
    this.todoService.toggleTodo(this.todo.id).subscribe({
      next: (updated) => {
        if (updated) this.todo = updated;
      }
    });
  }

  async deleteTodo() {
    if (!this.todo) return;
    const confirmed = await this.showConfirm('Are you sure you want to delete this todo?');
    if (!confirmed) return;
    this.todoService.deleteTodo(this.todo.id).subscribe({
      next: () => this.router.navigate(['/todos'])
    });
  }

  showConfirm(message: string): Promise<boolean> {
    return new Promise((resolve) => {
      this.confirmMessage = message;
      this.confirmResolve = resolve;
      this.showConfirmDialog = true;
    });
  }

  onConfirmYes() {
    this.showConfirmDialog = false;
    this.confirmResolve?.(true);
    this.confirmResolve = null;
  }

  onConfirmNo() {
    this.showConfirmDialog = false;
    this.confirmResolve?.(false);
    this.confirmResolve = null;
  }

  editTodo() {
    if (!this.todo) return;
    this.editTitle = this.todo.title;
    this.editDescription = this.todo.description || '';
    this.editCategory = this.todo.category || 'other';
    this.editPriority = this.todo.priority || 'medium';
    this.editDueDate = this.todo.dueDate ? new Date(this.todo.dueDate).toISOString().split('T')[0] : '';
    this.editSuccessMessage = '';
    this.showEditDialog = true;
    this.cdr.detectChanges();
  }

  saveEdit() {
    if (!this.todo || !this.editTitle.trim()) return;
    const updated = {
      ...this.todo,
      title: this.editTitle.trim(),
      description: this.editDescription.trim() || undefined,
      category: this.editCategory,
      priority: this.editPriority,
      dueDate: this.editDueDate ? new Date(this.editDueDate) : undefined
    };
    this.todoService.updateTodo(this.todo.id, updated).subscribe({
      next: (result) => {
        this.todo = result;
        this.showEditDialog = false;
        this.editSuccessMessage = 'Task updated successfully!';
        this.cdr.detectChanges();
        setTimeout(() => { this.editSuccessMessage = ''; this.cdr.detectChanges(); }, 3000);
      },
      error: (err) => {
        console.error('Error updating todo:', err);
        this.errorMessage = 'Failed to update task.';
        this.showEditDialog = false;
        this.cdr.detectChanges();
      }
    });
  }

  cancelEdit() {
    this.showEditDialog = false;
    this.cdr.detectChanges();
  }

  getPriorityColor(priority?: string): string {
    const colors: Record<string, string> = { low: '#22c55e', medium: '#f59e0b', high: '#ef4444' };
    return colors[(priority || 'medium').toLowerCase()] || '#f59e0b';
  }

  getPriorityEmoji(priority?: string): string {
    const emojis: Record<string, string> = { low: '🟢', medium: '🟡', high: '🔴' };
    return emojis[(priority || 'medium').toLowerCase()] || '🟡';
  }

  getCategoryEmoji(category?: string): string {
    const emojis: Record<string, string> = { work: '💼', personal: '👤', study: '📚', shopping: '🛍️', health: '💪', other: '📌' };
    return emojis[(category || 'other').toLowerCase()] || '📌';
  }
}
