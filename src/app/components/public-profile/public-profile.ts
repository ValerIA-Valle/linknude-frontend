import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { ApiService } from '../../services/api';
import { Profile } from '../../models/profile';
import { Link } from '../../models/link';
import { getPlatform, PlatformOption } from '../../utils/link-platform';

@Component({
  selector: 'app-public-profile',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './public-profile.html',
  styleUrl: './public-profile.css'
})
export class PublicProfileComponent implements OnInit {
  username: string = '';
  profile?: Profile;
  links: Link[] = [];

  isLoading: boolean = true;
  hasError: boolean = false;

  get initials(): string {
    const name = this.profile?.displayName || this.profile?.title || this.username;
    return name.charAt(0).toUpperCase();
  }

  constructor(
    private route: ActivatedRoute,
    private apiService: ApiService
  ) {}

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      this.username = params.get('username') || '';
      if (this.username) this.loadPublicData();
      else {
        this.isLoading = false;
        this.hasError = true;
      }
    });
  }

  loadPublicData(): void {
    this.isLoading = true;
    this.hasError = false;

    // Cargar perfil
    this.apiService.getPublicProfile(this.username).subscribe({
      next: (data: Profile) => {
        this.profile = data;
        this.links = (data.links ?? [])
          .filter(link => link.isActive !== false && link.active !== false)
          .sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
        this.isLoading = false;
      },
      error: (err: unknown) => {
        console.error('Error al cargar perfil:', err);
        this.isLoading = false;
        this.hasError = true;
      }
    });

  }

  getPlatform(link: Link): PlatformOption {
    return getPlatform(link);
  }

  onLinkClick(linkId?: number): void {
    if (linkId === undefined) return;
    this.apiService.registerClick(linkId).subscribe({
      error: (error: unknown) => console.error('Error al registrar visita al enlace:', error)
    });
  }
}