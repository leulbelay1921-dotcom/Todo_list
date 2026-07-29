import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { LoginRequest, RegisterRequest, AuthResponse, User } from '../models/auth.model';

@Injectable({
  providedIn: 'root'
})
export class AuthController {
  constructor(private authService: AuthService) { }

  login(credentials: LoginRequest): Observable<AuthResponse> {
    return this.authService.login(credentials);
  }

  register(userData: RegisterRequest): Observable<AuthResponse> {
    return this.authService.register(userData);
  }

  logout(): void {
    this.authService.logout();
  }

  isAuthenticated(): boolean {
    return this.authService.isAuthenticated();
  }

  getCurrentUser(): User | null {
    return this.authService.getCurrentUser();
  }

  getToken(): string | null {
    return this.authService.getToken();
  }
}
