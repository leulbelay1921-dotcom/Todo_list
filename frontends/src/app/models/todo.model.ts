// src/app/models/todo.model.ts
export interface Todo {
  id: number;
  title: string;
  description?: string;
  completed: boolean;
  category?: string;
  priority?: 'low' | 'medium' | 'high';
  dueDate?: Date;
  createdAt: Date;
  updatedAt?: Date;
  userId?: number;
}

export interface TodoCreate {
  title: string;
  description: string;
  category: string;  // ✅ አዲስ
  priority: 'low' | 'medium' | 'high';  // ✅ አዲስ
  dueDate?: Date;  // ✅ አዲስ
}

export interface TodoUpdate {
  title?: string;
  description?: string;
  completed?: boolean;
  category?: string;  // ✅ አዲስ
  priority?: 'low' | 'medium' | 'high';  // ✅ አዲስ
  dueDate?: Date;  // ✅ አዲስ
}

export interface TodoStatistics {
  total: number;
  completed: number;
  pending: number;
  completionRate: number;
  byCategory: { [key: string]: number };  // ✅ አዲስ
  byPriority: { [key: string]: number };  // ✅ አዲስ
}

// ✅ አዲስ: Todo Filter
export interface TodoFilter {
  searchTerm?: string;
  category?: string;
  priority?: 'low' | 'medium' | 'high' | 'all';
  status?: 'all' | 'completed' | 'pending';
  sortBy?: 'title' | 'createdAt' | 'dueDate' | 'priority';
  sortOrder?: 'asc' | 'desc';
}