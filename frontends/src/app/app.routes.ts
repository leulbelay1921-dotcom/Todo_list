import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: '/register', pathMatch: 'full' },
  { path: 'login', loadComponent: () => import('./views/auth/login/login.component').then(m => m.LoginComponent) },
  { path: 'register', loadComponent: () => import('./views/auth/register/register.component').then(m => m.RegisterComponent) },
  { path: 'todos', loadComponent: () => import('./views/todos/todo-list/todo-list.component').then(m => m.TodoListComponent) },
  { path: 'todos/:id', loadComponent: () => import('./views/todos/todo/todo_details/tododetails').then(m => m.TodoDetailComponent) },
  { path: '**', redirectTo: '/register' }
];
