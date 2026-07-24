import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Todo } from '../models/todo.model';
export type { Todo };

export interface TodoPage {
  content: Todo[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class TodoService {

  private apiUrl = 'http://localhost:8080/api/todos';

  constructor(private http: HttpClient) { }

  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('token');
    let headers = new HttpHeaders({
      'Content-Type': 'application/json'
    });
    if (token) {
      headers = headers.set('Authorization', `Bearer ${token}`);
    }
    return headers;
  }

  getTodos(page: number = 0, size: number = 10): Observable<any> {
    return this.http.get<any>(
      `${this.apiUrl}?page=${page}&size=${size}`,
      {
        headers: this.getHeaders()
      }
    );
  }

  createTodo(todo: Todo): Observable<Todo> {
    return this.http.post<Todo>(
      this.apiUrl,
      todo,
      {
        headers: this.getHeaders()
      }
    );
  }

  updateTodo(id: number, todo: Todo): Observable<Todo> {
    return this.http.put<Todo>(
      `${this.apiUrl}/${id}`,
      todo,
      {
        headers: this.getHeaders()
      }
    );
  }

  toggleTodo(id: number): Observable<Todo> {
    return this.http.patch<Todo>(
      `${this.apiUrl}/${id}/toggle`,
      {},
      {
        headers: this.getHeaders()
      }
    );
  }

  deleteTodo(id: number): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/${id}`,
      {
        headers: this.getHeaders()
      }
    );
  }

  deleteCompletedTodos(): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/completed`,
      {
        headers: this.getHeaders()
      }
    );
  }

  getStats(): Observable<any> {
    return this.http.get(
      `${this.apiUrl}/stats`,
      {
        headers: this.getHeaders()
      }
    );
  }
}