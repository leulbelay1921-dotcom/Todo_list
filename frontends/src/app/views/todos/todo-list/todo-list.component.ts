import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TodoService, Todo } from '../../../services/todo.service';

@Component({
  selector: 'app-todo-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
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

  isSubmitting = false;
  isLoading = false;
  errorMessage = '';
  showFilters = false;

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

  // 📄 Pagination State
  currentPage = 0;
  pageSize = 10;
  totalPages = 1;
  totalElements = 0;
  pageSizeOptions = [5, 10, 20, 50];

  constructor(private todoService: TodoService) { }

  ngOnInit() {
    this.loadTodos();
  }

  loadTodos(page: number = this.currentPage) {
    this.isLoading = true;
    this.errorMessage = '';
    this.currentPage = page;

    this.todoService.getTodos(page, this.pageSize).subscribe({
      next: (data: any) => {
        try {
          if (Array.isArray(data)) {
            this.todos = data;
            this.totalElements = data.length;
            this.totalPages = Math.ceil(data.length / this.pageSize) || 1;
          } else if (data && Array.isArray(data.content)) {
            this.todos = data.content;
            this.totalElements = data.totalElements !== undefined ? data.totalElements : data.content.length;
            this.totalPages = data.totalPages !== undefined ? data.totalPages : (Math.ceil(this.totalElements / this.pageSize) || 1);
            this.currentPage = data.number !== undefined ? data.number : page;
          } else {
            this.todos = [];
            this.totalElements = 0;
            this.totalPages = 1;
          }
          this.applyFilters();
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

  minDate = new Date().toISOString().split('T')[0];

  isPastDate(dateString?: string): boolean {
    if (!dateString) return false;
    const selectedDate = new Date(dateString);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    selectedDate.setHours(0, 0, 0, 0);
    return selectedDate < today;
  }

  addTodo() {
    this.submitted = true;
    this.errorMessage = '';

    if (!this.newTodoTitle || !this.newTodoTitle.trim()) {
      return;
    }

    if (this.newTodoDueDate && this.isPastDate(this.newTodoDueDate)) {
      this.errorMessage = '⚠️ Due date cannot be in the past!';
      return;
    }

    const title = this.newTodoTitle.trim();
    const description = this.newTodoDescription && this.newTodoDescription.trim() ? this.newTodoDescription.trim() : undefined;
    const category = this.newTodoCategory || 'other';
    const priority = this.newTodoPriority || 'medium';
    const dueDateStr = this.newTodoDueDate || undefined;

    // ⚡ 1. Optimistic UI Update: Create temporary item & insert immediately (0ms delay)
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
    this.applyFilters();
    this.updateStatistics();

    // ⚡ 2. Sync with backend asynchronously in background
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
        // Replace temp item with real saved entity from server
        const index = this.todos.findIndex(t => t.id === tempId);
        if (index !== -1) {
          if (saved && saved.id) {
            this.todos[index] = saved;
          } else {
            this.todos[index].id = Date.now(); // Fallback ID if server didn't return ID
          }
          this.applyFilters();
          this.updateStatistics();
        }
      },
      error: (err) => {
        console.error('Error creating todo:', err);
        // Rollback optimistic item if request failed
        this.todos = this.todos.filter(t => t.id !== tempId);
        this.applyFilters();
        this.updateStatistics();
        if (err && (err.status === 401 || err.status === 403)) {
          this.errorMessage = 'Session expired or unauthenticated. Please log in.';
        } else {
          this.errorMessage = err?.error?.message || 'Failed to sync task with server.';
        }
      }
    });
  }

  toggleTodo(id: number) {
    const index = this.todos.findIndex(t => t.id === id);
    if (index === -1) return;

    // ⚡ Optimistic toggle
    const oldStatus = this.todos[index].completed;
    this.todos[index].completed = !oldStatus;
    this.applyFilters();
    this.updateStatistics();

    this.todoService.toggleTodo(id).subscribe({
      next: (updated) => {
        if (updated && typeof updated.completed === 'boolean') {
          this.todos[index] = updated;
          this.applyFilters();
          this.updateStatistics();
        }
      },
      error: (err) => {
        console.error('Error toggling todo:', err);
        // Rollback on error
        this.todos[index].completed = oldStatus;
        this.applyFilters();
        this.updateStatistics();
      }
    });
  }

  updateTodo(todo: Todo) {
    const title = prompt('Edit todo title', todo.title);
    if (!title || !title.trim()) return;

    const updated = { ...todo, title: title.trim() };

    this.todoService.updateTodo(todo.id, updated).subscribe({
      next: (result) => {
        const index = this.todos.findIndex(t => t.id === todo.id);
        if (index !== -1) {
          this.todos[index] = result;
        }
        this.applyFilters();
        this.updateStatistics();
      },
      error: (err) => {
        console.error('Error updating todo:', err);
      }
    });
  }

  deleteTodo(id: number) {
    if (!confirm('Are you sure you want to delete this todo?')) return;

    this.todoService.deleteTodo(id).subscribe({
      next: () => {
        this.todos = this.todos.filter(t => t.id !== id);
        this.applyFilters();
        this.updateStatistics();
      },
      error: (err) => {
        console.error('Error deleting todo:', err);
      }
    });
  }

  applyFilters() {
    let result = Array.isArray(this.todos) ? [...this.todos] : [];

    // 1. Search Filter
    if (this.filter.searchTerm && this.filter.searchTerm.trim() !== '') {
      const text = this.filter.searchTerm.trim().toLowerCase();
      result = result.filter(todo => {
        if (!todo) return false;
        const titleMatches = todo.title ? todo.title.toLowerCase().includes(text) : false;
        const descMatches = todo.description ? todo.description.toLowerCase().includes(text) : false;
        return titleMatches || descMatches;
      });
    }

    // 2. Category Filter (Case-insensitive)
    if (this.filter.category && this.filter.category.toLowerCase() !== 'all') {
      const targetCat = this.filter.category.toLowerCase();
      result = result.filter(todo => {
        if (!todo) return false;
        const cat = todo.category ? todo.category.toLowerCase() : 'other';
        return cat === targetCat;
      });
    }

    // 3. Priority Filter (Case-insensitive)
    if (this.filter.priority && this.filter.priority.toLowerCase() !== 'all') {
      const targetPriority = this.filter.priority.toLowerCase();
      result = result.filter(todo => {
        if (!todo) return false;
        const prio = todo.priority ? todo.priority.toLowerCase() : 'medium';
        return prio === targetPriority;
      });
    }

    // 4. Status Filter
    if (this.filter.status && this.filter.status.toLowerCase() !== 'all') {
      const targetStatus = this.filter.status.toLowerCase();
      result = result.filter(todo => {
        if (!todo) return false;
        if (targetStatus === 'completed') return todo.completed === true;
        if (targetStatus === 'pending') return todo.completed === false;
        return true;
      });
    }

    this.filteredTodos = result;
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

  clearAllTodos() {
    if (!confirm('Are you sure you want to clear all todos?')) return;
    this.todos = [];
    this.applyFilters();
    this.updateStatistics();
  }
}