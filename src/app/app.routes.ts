import { Routes } from '@angular/router';
import { DashboardComponent } from './components/dashboard/dashboard';
import { PublicProfileComponent } from './components/public-profile/public-profile';
import { LandingComponent } from './components/landing/landing';
import { LoginComponent } from './components/auth/login';
import { RegisterComponent } from './components/auth/register';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
  { path: '', component: LandingComponent, pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'dashboard', component: DashboardComponent, canActivate: [authGuard] },
  { path: ':username', component: PublicProfileComponent }
];