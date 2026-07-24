// src/app/controllers/todo.controller.ts
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { TodoService } from '../services/todo.service';
import {
  Todo, TodoCreate, TodoUpdate,
  TodoStatistics, TodoFilter
} from '../models/todo.model';

@Injectable({
  providedIn: 'root'
})
export class TodoController {
  constructor(private todoService: TodoService) { }

  // ... የቀደሙት ሜቶዶች ...

  // ✅ አዲስ: Filter የተደረጉ Todos
  getFilteredTodos(filter: TodoFilter): Observable<Todo[]> {
    return this.todoService.getTodos().pipe(
      map(todos => this.applyFilters(todos, filter))
    );
  }

  // ✅ አዲስ: Filter አግልግሎት
  private applyFilters(todos: Todo[], filter: TodoFilter): Todo[] {
    let filtered = [...todos];

    // Search filter
    if (filter.searchTerm) {
      const term = filter.searchTerm.toLowerCase();
      filtered = filtered.filter(t =>
        t.title.toLowerCase().includes(term) ||
        (t.description ? t.description.toLowerCase().includes(term) : false)
      );
    }

    // Category filter
    if (filter.category && filter.category !== 'all') {
      filtered = filtered.filter(t => t.category === filter.category);
    }

    // Priority filter
    if (filter.priority && filter.priority !== 'all') {
      filtered = filtered.filter(t => t.priority === filter.priority);
    }

    // Status filter
    if (filter.status && filter.status !== 'all') {
      const isCompleted = filter.status === 'completed';
      filtered = filtered.filter(t => t.completed === isCompleted);
    }

    // Sort
    if (filter.sortBy) {
      filtered.sort((a, b) => {
        let aVal: any = a[filter.sortBy as keyof Todo];
        let bVal: any = b[filter.sortBy as keyof Todo];

        if (filter.sortOrder === 'desc') {
          [aVal, bVal] = [bVal, aVal];
        }

        if (typeof aVal === 'string') {
          return aVal.localeCompare(bVal);
        }
        return (aVal || 0) - (bVal || 0);
      });
    }

    return filtered;
  }

  // ✅ አዲስ: የተሻሻለ ስታቲስቲክስ
  calculateStatistics(todos: Todo[]): TodoStatistics {
    const total = todos.length;
    const completed = todos.filter(t => t.completed).length;
    const pending = total - completed;
    const completionRate = total > 0 ? (completed / total) * 100 : 0;

    // Category statistics
    const byCategory: { [key: string]: number } = {};
    todos.forEach(t => {
      const cat = t.category || 'other';
      byCategory[cat] = (byCategory[cat] || 0) + 1;
    });

    // Priority statistics
    const byPriority: { [key: string]: number } = {};
    todos.forEach(t => {
      const prio = t.priority || 'medium';
      byPriority[prio] = (byPriority[prio] || 0) + 1;
    });

    return {
      total,
      completed,
      pending,
      completionRate,
      byCategory,
      byPriority
    };
  }

  // ✅ አዲስ: ሁሉንም ምድቦች አግኝ
  getCategories(todos: Todo[]): string[] {
    const categories = new Set<string>(todos.map(t => t.category || 'other'));
    return ['all', ...Array.from(categories)];
  }

  // ✅ አዲስ: በምድብ ቆጠራ
  getCategoryCount(todos: Todo[], category: string): number {
    return todos.filter(t => (t.category || 'other') === category).length;
  }
}