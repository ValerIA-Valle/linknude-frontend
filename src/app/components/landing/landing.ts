import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './landing.html',
  styleUrl: './landing.css'
})
export class LandingComponent {
  username = '';
  readonly profileUsername = 'usuario';
  readonly profileName = 'Usuario';
  readonly profileBio = 'Creando cosas bonitas y compartiendo inspiración ✿';

  constructor(private router: Router) {}

  goToRegister(): void {
    const username = this.username.trim();
    if (username) {
      void this.router.navigate(['/register'], { queryParams: { username } });
    }
  }
}
