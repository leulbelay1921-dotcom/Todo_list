import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute, RouterModule } from '@angular/router';
import { TodoService, Todo } from '../../../services/todo.service';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-todo-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './todo-list.component.html',
  styleUrls: ['./todo-list.component.css']
})
export class TodoListComponent implements OnInit {
  todos: Todo[] = [];
  filteredTodos: Todo[] = [];
  submitted = false;

  newTodoTitle = '';
  newTodoDescription = '';
  newTodoCategory = 'personal';
  newTodoPriority: 'low' | 'medium' | 'high' = 'medium';
  newTodoDueDate = '';

  clickTimer: any = null;

  isSubmitting = false;
  isLoading = false;
  errorMessage = '';
  successMessage = '';
  showFilters = false;

  showConfirmDialog = false;
  confirmMessage = '';
  confirmResolve: ((result: boolean) => void) | null = null;

  showEditDialog = false;
  editDialogTitle = '';
  editDialogResolve: ((result: string | null) => void) | null = null;

  showDateConfirmDialog = false;
  dateConfirmDate = '';
  dateConfirmResolve: ((result: string | null) => void) | null = null;

  categories = [
    'all',
    'work',
    'personal',
    'study',
    'shopping',
    'health',
    'other'
  ];

  filter = {
    searchTerm: '',
    category: 'all',
    priority: 'all',
    status: 'all'
  };

  statistics = {
    total: 0,
    completed: 0,
    pending: 0,
    completionRate: 0,
    byCategory: {} as Record<string, number>
  };

  currentPage = 0;
  pageSize = 10;
  totalPages = 1;
  totalElements = 0;
  pageSizeOptions = [5, 10, 20, 50];

  minDate = new Date().toISOString().split('T')[0];
  today = new Date();

  constructor(
    private todoService: TodoService,
    private authService: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit() {
    this.loadTodos();
  }

  onLogout() {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  onTaskClick(todo: Todo) {
    if (this.clickTimer) {
      clearTimeout(this.clickTimer);
      this.clickTimer = null;
      this.updateTodo(todo);
      return;
    }
    this.clickTimer = setTimeout(() => {
      this.clickTimer = null;
      if (todo.id > 0) {
        this.router.navigate(['/todos', todo.id], { state: { todo } });
      }
    }, 350);
  }

  viewTodoDetail(id: number) {
    this.router.navigate(['/todos', id]);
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

  showEdit(initialTitle: string): Promise<string | null> {
    return new Promise((resolve) => {
      this.editDialogTitle = initialTitle;
      this.editDialogResolve = resolve;
      this.showEditDialog = true;
    });
  }

  onEditSave() {
    const val = this.editDialogTitle.trim();
    this.showEditDialog = false;
    this.editDialogResolve?.(val || null);
    this.editDialogResolve = null;
  }

  onEditCancel() {
    this.showEditDialog = false;
    this.editDialogResolve?.(null);
    this.editDialogResolve = null;
  }

  showDateConfirm(): Promise<string | null> {
    return new Promise((resolve) => {
      this.dateConfirmDate = this.minDate;
      this.dateConfirmResolve = resolve;
      this.showDateConfirmDialog = true;
    });
  }

  onDateConfirmSave() {
    const val = this.dateConfirmDate.trim();
    this.showDateConfirmDialog = false;
    this.dateConfirmResolve?.(val || null);
    this.dateConfirmResolve = null;
  }

  onDateConfirmSkip() {
    this.showDateConfirmDialog = false;
    this.dateConfirmResolve?.(null);
    this.dateConfirmResolve = null;
  }

  onDateConfirmCancel() {
    this.showDateConfirmDialog = false;
    this.dateConfirmResolve?.(null);
    this.dateConfirmResolve = null;
  }

  showSuccess(message: string) {
    this.successMessage = message;
    setTimeout(() => { this.successMessage = ''; }, 3000);
  }

  loadTodos(page: number = this.currentPage) {
    this.isLoading = true;
    this.errorMessage = '';
    this.currentPage = page;

    const filters: any = {};
    if (this.filter.searchTerm) filters.search = this.filter.searchTerm;
    if (this.filter.category !== 'all') filters.category = this.filter.category;
    if (this.filter.priority !== 'all') filters.priority = this.filter.priority;
    if (this.filter.status === 'completed') filters.completed = true;
    if (this.filter.status === 'pending') filters.completed = false;

    this.todoService.getTodos(page, this.pageSize, filters).subscribe({
      next: (data: any) => {
        try {
          if (Array.isArray(data)) {
            this.todos = data;
            this.filteredTodos = data;
            this.totalElements = data.length;
            this.totalPages = Math.ceil(data.length / this.pageSize) || 1;
          } else if (data && Array.isArray(data.content)) {
            this.todos = data.content;
            this.filteredTodos = data.content;
            this.totalElements = data.totalElements !== undefined ? data.totalElements : data.content.length;
            this.totalPages = data.totalPages !== undefined ? data.totalPages : (Math.ceil(this.totalElements / this.pageSize) || 1);
            this.currentPage = data.number !== undefined ? data.number : page;
          } else {
            this.todos = [];
            this.filteredTodos = [];
            this.totalElements = 0;
            this.totalPages = 1;
          }
          this.updateStatistics();
        } catch (e) {
          console.error('Error processing todos response:', e);
          this.errorMessage = 'An error occurred while processing task data.';
        } finally {
          this.isLoading = false;
        }
      },
      error: (err) => {
        console.error('Failed to load todos:', err);
        if (err && (err.status === 401 || err.status === 403)) {
          this.errorMessage = 'Session expired or unauthenticated. Please log in.';
        } else {
          this.errorMessage = 'Failed to load todos. Please check your connection.';
        }
        this.isLoading = false;
      }
    });
  }

  onPageChange(newPage: number) {
    if (newPage < 0 || newPage >= this.totalPages) return;
    this.loadTodos(newPage);
  }

  onPageSizeChange(newSize: number) {
    this.pageSize = Number(newSize);
    this.currentPage = 0;
    this.loadTodos(0);
  }

  getPageNumbers(): number[] {
    const pages: number[] = [];
    const maxVisible = 5;
    let start = Math.max(0, this.currentPage - Math.floor(maxVisible / 2));
    let end = Math.min(this.totalPages - 1, start + maxVisible - 1);
    if (end - start + 1 < maxVisible) {
      start = Math.max(0, end - maxVisible + 1);
    }
    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    return pages;
  }

  getStartIndex(): number {
    if (this.totalElements === 0) return 0;
    return this.currentPage * this.pageSize + 1;
  }

  getEndIndex(): number {
    return Math.min((this.currentPage + 1) * this.pageSize, this.totalElements);
  }

  isPastDate(dateString?: string): boolean {
    if (!dateString) return false;
    const selectedDate = new Date(dateString);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    selectedDate.setHours(0, 0, 0, 0);
    return selectedDate < today;
  }

  async addTodo() {
    this.submitted = true;
    this.errorMessage = '';
    this.successMessage = '';

    if (!this.newTodoTitle || !this.newTodoTitle.trim()) {
      return;
    }

    if (this.newTodoDueDate && this.isPastDate(this.newTodoDueDate)) {
      this.errorMessage = 'Due date cannot be in the past!';
      return;
    }

    let dueDateStr = this.newTodoDueDate || undefined;

    if (!dueDateStr) {
      const result = await this.showDateConfirm();
      if (result === null) {
        this.errorMessage = 'Please select a due date for this task.';
        return;
      }
      dueDateStr = result;
    }

    const title = this.newTodoTitle.trim();
    const description = this.newTodoDescription && this.newTodoDescription.trim() ? this.newTodoDescription.trim() : undefined;
    const category = this.newTodoCategory || 'other';
    const priority = this.newTodoPriority || 'medium';

    this.isSubmitting = true;

    const tempId = -Date.now();
    const optimisticTodo: Todo = {
      id: tempId,
      title: title,
      description: description,
      completed: false,
      category: category,
      priority: priority,
      dueDate: dueDateStr ? new Date(dueDateStr) : undefined,
      createdAt: new Date()
    };

    this.todos.unshift(optimisticTodo);
    this.clearForm();
    this.filteredTodos = [...this.todos];
    this.updateStatistics();

    const payload: any = {
      title: title,
      description: description,
      completed: false,
      category: category,
      priority: priority,
      dueDate: dueDateStr
    };

    this.todoService.createTodo(payload).subscribe({
      next: (saved) => {
        const index = this.todos.findIndex(t => t.id === tempId);
        if (index !== -1) {
          if (saved && saved.id) {
            this.todos[index] = saved;
          } else {
            this.todos[index].id = Date.now();
          }
          this.filteredTodos = [...this.todos];
          this.updateStatistics();
        }
        this.showSuccess('Task added successfully!');
      },
      error: (err) => {
        console.error('Error creating todo:', err);
        this.todos = this.todos.filter(t => t.id !== tempId);
        this.filteredTodos = [...this.todos];
        this.updateStatistics();
        if (err && (err.status === 401 || err.status === 403)) {
          this.errorMessage = 'Session expired or unauthenticated. Please log in.';
        } else {
          this.errorMessage = err?.error?.message || 'Failed to sync task with server.';
        }
      }
    }).add(() => {
      this.isSubmitting = false;
      this.cdr.detectChanges();
    });
  }

  toggleTodo(id: number) {
    const index = this.todos.findIndex(t => t.id === id);
    if (index === -1) return;

    this.errorMessage = '';
    this.successMessage = '';

    const oldStatus = this.todos[index].completed;
    this.todos[index].completed = !oldStatus;
    this.filteredTodos = [...this.todos];
    this.updateStatistics();

    this.todoService.toggleTodo(id).subscribe({
      next: (updated) => {
        if (updated && typeof updated.completed === 'boolean') {
          this.todos[index] = updated;
        }
        this.loadTodos(this.currentPage);
        this.showSuccess(oldStatus ? 'Task marked as pending.' : 'Task completed!');
      },
      error: (err) => {
        console.error('Error toggling todo:', err);
        this.todos[index].completed = oldStatus;
        this.loadTodos(this.currentPage);
        this.errorMessage = 'Failed to update task status.';
      }
    });
  }

  async updateTodo(todo: Todo) {
    const title = await this.showEdit(todo.title);
    if (!title || !title.trim()) return;

    this.errorMessage = '';
    this.successMessage = '';

    const updated = { ...todo, title: title.trim() };

    this.todoService.updateTodo(todo.id, updated).subscribe({
      next: (result) => {
        const index = this.todos.findIndex(t => t.id === todo.id);
        if (index !== -1) {
          this.todos[index] = result;
        }
        this.loadTodos(this.currentPage);
        this.showSuccess('Task updated successfully!');
      },
      error: (err) => {
        console.error('Error updating todo:', err);
        this.errorMessage = 'Failed to update task.';
      }
    });
  }

  async deleteTodo(id: number) {
    const confirmed = await this.showConfirm('Are you sure you want to delete this todo?');
    if (!confirmed) return;

    this.errorMessage = '';
    this.successMessage = '';

    this.todoService.deleteTodo(id).subscribe({
      next: () => {
        this.todos = this.todos.filter(t => t.id !== id);
        this.loadTodos(this.currentPage);
        this.showSuccess('Task deleted successfully!');
      },
      error: (err) => {
        console.error('Error deleting todo:', err);
        this.errorMessage = 'Failed to delete task.';
      }
    });
  }

  applyFilters() {
    this.currentPage = 0;
    this.loadTodos(0);
  }

  updateStatistics() {
    if (!Array.isArray(this.todos)) {
      this.todos = [];
    }
    const total = this.todos.length;
    const completed = this.todos.filter(t => t && t.completed).length;

    this.statistics.total = total;
    this.statistics.completed = completed;
    this.statistics.pending = total - completed;
    this.statistics.completionRate = total ? Math.round((completed / total) * 100) : 0;

    const category: Record<string, number> = {};
    this.todos.forEach(todo => {
      if (todo) {
        const c = todo.category ? todo.category.toLowerCase() : 'other';
        category[c] = (category[c] || 0) + 1;
      }
    });
    this.statistics.byCategory = category;
  }

  clearForm() {
    this.newTodoTitle = '';
    this.newTodoDescription = '';
    this.newTodoCategory = 'personal';
    this.newTodoPriority = 'medium';
    this.newTodoDueDate = '';
  }

  toggleFilters() {
    this.showFilters = !this.showFilters;
  }

  resetFilters() {
    this.filter = {
      searchTerm: '',
      category: 'all',
      priority: 'all',
      status: 'all'
    };
    this.applyFilters();
  }

  getPriorityColor(priority?: string) {
    const p = (priority || 'medium').toLowerCase();
    const colors: Record<string, string> = {
      low: '#22c55e',
      medium: '#f59e0b',
      high: '#ef4444'
    };
    return colors[p] || '#f59e0b';
  }

  getPriorityEmoji(priority?: string) {
    const p = (priority || 'medium').toLowerCase();
    const e: Record<string, string> = {
      low: '🟢',
      medium: '🟡',
      high: '🔴'
    };
    return e[p] || '🟡';
  }

  getCategoryEmoji(category?: string) {
    const c = (category || 'other').toLowerCase();
    const e: Record<string, string> = {
      work: '💼',
      personal: '👤',
      study: '📚',
      shopping: '🛍️',
      health: '💪',
      other: '📌'
    };
    return e[c] || '📌';
  }

  getCategoryKeys(): string[] {
    return Object.keys(this.statistics.byCategory);
  }

  async clearAllTodos() {
    const confirmed = await this.showConfirm('Are you sure you want to delete all todos?');
    if (!confirmed) return;
    this.errorMessage = '';
    this.successMessage = '';

    const todoIds = this.todos.filter(t => t.id > 0).map(t => t.id);
    if (todoIds.length === 0) {
      this.todos = [];
      this.filteredTodos = [];
      this.updateStatistics();
      return;
    }

    let deleted = 0;
    for (const id of todoIds) {
      this.todoService.deleteTodo(id).subscribe({
        next: () => {
          deleted++;
          if (deleted === todoIds.length) {
            this.todos = [];
            this.filteredTodos = [];
            this.updateStatistics();
            this.showSuccess('All tasks deleted!');
          }
        },
        error: (err) => {
          console.error('Error deleting todo:', err);
          deleted++;
          if (deleted === todoIds.length) {
            this.loadTodos(0);
            this.showSuccess('All tasks deleted!');
          }
        }
      });
    }
  }
}
