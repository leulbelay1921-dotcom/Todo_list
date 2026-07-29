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
  category: string;
  priority: 'low' | 'medium' | 'high';
  dueDate?: Date;
}

export interface TodoUpdate {
  title?: string;
  description?: string;
  completed?: boolean;
  category?: string;
  priority?: 'low' | 'medium' | 'high';
  dueDate?: Date;
}

export interface TodoStatistics {
  total: number;
  completed: number;
  pending: number;
  completionRate: number;
  byCategory: { [key: string]: number };
  byPriority: { [key: string]: number };
}


export interface TodoFilter {
  searchTerm?: string;
  category?: string;
  priority?: 'low' | 'medium' | 'high' | 'all';
  status?: 'all' | 'completed' | 'pending';
  sortBy?: 'title' | 'createdAt' | 'dueDate' | 'priority';
  sortOrder?: 'asc' | 'desc';
}