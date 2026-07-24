import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.css']
})
export class RegisterComponent {
  fullName = '';
  username = '';
  email = '';
  password = '';
  confirmPassword = '';
  isLoading = false;
  errorMessage = '';
  successMessage = '';

  constructor(private http: HttpClient, private router: Router) { }

  onRegister() {
    // ሁሉንም መስኮች መሙላት አለብህ
    if (!this.fullName || !this.username || !this.email || !this.password) {
      this.errorMessage = 'Please fill in all fields';
      return;
    }

    if (this.password !== this.confirmPassword) {
      this.errorMessage = 'Passwords do not match';
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    const payload = {
      fullName: this.fullName,
      username: this.username,
      email: this.email,
      password: this.password
    };

    // ወደ ቤክኤንድ መላክ
    this.http.post('http://localhost:8080/api/auth/register', payload)
      .subscribe({
        next: (response) => {
          console.log('Success:', response);
          this.isLoading = false;
          this.successMessage = 'Registration successful!';
          // ወደ መግቢያ ገጽ ሂድ
          this.router.navigate(['/login']);
        },
        error: (error) => {
          console.error('Error:', error);
          this.isLoading = false;
          console.log(error);

          this.errorMessage =
            typeof error.error === 'string'
              ? error.error
              : JSON.stringify(error.error);

          this.isLoading = false;
        }
      });
  }
}
