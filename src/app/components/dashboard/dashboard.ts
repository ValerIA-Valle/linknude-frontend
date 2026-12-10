import { Component, ElementRef, OnInit, ViewChild, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CdkDragDrop, moveItemInArray, DragDropModule } from '@angular/cdk/drag-drop';
import Swal from 'sweetalert2/dist/sweetalert2.esm.all.js';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize, TimeoutError, timeout } from 'rxjs';
import { ApiService } from '../../services/api';
import { Link } from '../../models/link';
import { AuthService } from '../../services/auth';
import { getPlatform, makePlatformUrl, PlatformOption, PLATFORMS } from '../../utils/link-platform';

const Alert = Swal.mixin({ confirmButtonColor: '#C87D87' });

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, DragDropModule, RouterLink],
  templateUrl: './dashboard.html',
  styleUrls: ['./dashboard.css', './dashboard-links.css', './dashboard-modals.css']
})
export class DashboardComponent implements OnInit {
  @ViewChild('avatarInput') avatarInput?: ElementRef<HTMLInputElement>;

  readonly platforms = PLATFORMS;
  links: Link[] = [];
  userId = 0;
  username = '';
  displayName = '';
  bio = '';
  avatarUrl = '';
  readonly isSavingProfile = signal(false);
  readonly isSavingLink = signal(false);
  isSaving = false;
  saveError = false;
  saveSuccess = false;
  showLinkModal = false;
  showShareModal = false;
  selectedPlatform?: PlatformOption;
  editingLinkId?: number;
  linkTitle = '';
  linkInput = '';
  copied = false;

  constructor(
    private apiService: ApiService,
    private authService: AuthService,
    private router: Router
  ) {}

  get publicUrl(): string {
    return `${window.location.origin}/${encodeURIComponent(this.username)}`;
  }

  get qrCodeUrl(): string {
    return `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(this.publicUrl)}`;
  }

  ngOnInit(): void {
    const user = this.authService.currentUser();
    if (!user) return;

    this.userId = user.id;
    this.username = user.username;
    this.displayName = user.displayName ?? user.username;
    this.bio = user.bio ?? '';
    this.avatarUrl = user.avatarUrl ?? '';
    this.loadProfile();
    this.loadLinks();
  }

  logout(): void {
    this.authService.logout();
    void this.router.navigate(['/login']);
  }

  loadProfile(): void {
    this.apiService.getUserById(this.userId).subscribe({
      next: user => {
        this.displayName = user.displayName ?? this.displayName ?? this.username;
        this.bio = user.bio ?? this.bio;
        this.avatarUrl = user.avatarUrl ?? this.avatarUrl;
        const currentUser = this.authService.currentUser();
        this.authService.updateCurrentUser({
          id: this.userId,
          username: this.username,
          email: user.email ?? currentUser?.email ?? '',
          displayName: this.displayName,
          bio: this.bio,
          avatarUrl: this.avatarUrl
        });
      },
      error: (error: unknown) => console.error('Error al cargar perfil:', error)
    });
  }

  loadLinks(): void {
    this.apiService.getUserLinks(this.userId).subscribe({
      next: (data: Link[]) => {
        this.links = data.sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
      },
      error: (error: unknown) => console.error('Error al cargar enlaces:', error)
    });
  }

  openAvatarPicker(): void {
    this.avatarInput?.nativeElement.click();
  }

  onAvatarSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif'].includes(file.type)) {
      void Alert.fire({ icon: 'warning', title: 'Formato no válido', text: 'Selecciona una imagen PNG, JPG, WebP, GIF o AVIF.' });
      input.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      void Alert.fire({ icon: 'warning', title: 'Imagen demasiado grande', text: 'El tamaño máximo permitido es 5 MB.' });
      input.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        this.showAvatarLoadError();
        return;
      }

      const image = new Image();
      image.onload = () => {
        const scale = Math.min(300 / image.naturalWidth, 300 / image.naturalHeight, 1);
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        const context = canvas.getContext('2d');
        if (!context) {
          this.showAvatarLoadError();
          return;
        }

        try {
          context.drawImage(image, 0, 0, canvas.width, canvas.height);
          this.avatarUrl = canvas.toDataURL('image/jpeg', 0.8);
        } catch (error) {
          console.error('No se pudo procesar la imagen de perfil:', error);
          this.showAvatarLoadError();
        }
      };
      image.onerror = () => this.showAvatarLoadError();
      image.src = reader.result;
    };
    reader.onerror = () => {
      this.showAvatarLoadError();
    };
    reader.readAsDataURL(file);
    input.value = '';
  }

  saveProfile(): void {
    if (this.isSavingProfile()) return;
    if (this.displayName.trim().length === 0) {
      void Alert.fire({ icon: 'warning', title: 'Falta tu nombre', text: 'El nombre para mostrar no puede quedar vacío.' });
      return;
    }
    if (this.bio.length > 160) {
      void Alert.fire({ icon: 'warning', title: 'Biografía demasiado larga', text: 'La biografía puede tener hasta 160 caracteres.' });
      return;
    }
    if (!this.isValidAvatarUrl(this.avatarUrl)) {
      void Alert.fire({
        icon: 'warning',
        title: 'Foto no válida',
        text: 'Ingresa una URL de imagen HTTP(S) válida o selecciona una foto desde tu dispositivo.'
      });
      return;
    }

    this.isSavingProfile.set(true);
    const profile = {
      displayName: this.displayName.trim(),
      bio: this.bio,
      avatarUrl: this.avatarUrl
    };
    this.apiService.updateProfile(this.userId, profile).pipe(
      finalize(() => this.isSavingProfile.set(false))
    ).subscribe({
      next: user => {
        this.displayName = user.displayName ?? profile.displayName;
        this.bio = user.bio ?? profile.bio;
        this.avatarUrl = user.avatarUrl ?? profile.avatarUrl;
        const currentUser = this.authService.currentUser();
        this.authService.updateCurrentUser({
          id: this.userId,
          username: this.username,
          email: user.email ?? currentUser?.email ?? '',
          displayName: this.displayName,
          bio: this.bio,
          avatarUrl: this.avatarUrl
        });
        void Swal.fire({
          icon: 'success',
          title: '¡Perfil actualizado!',
          confirmButtonColor: '#C87D87',
          text: 'Tus cambios ya están publicados.'
        });
      },
      error: (err: unknown) => {
        if (err instanceof HttpErrorResponse) {
          console.error('Error al actualizar perfil:', err, { status: err.status, error: err.error });
        } else {
          console.error('Error al actualizar perfil:', err);
        }
        const serverMessage = err instanceof HttpErrorResponse &&
          typeof err.error?.message === 'string'
          ? err.error.message
          : undefined;
        void Swal.fire({
          icon: 'error',
          confirmButtonColor: '#C87D87',
          title: 'No se pudo guardar',
          text: serverMessage ?? 'No pudimos actualizar tu perfil. Inténtalo nuevamente.'
        });
      }
    });
  }

  openLinkModal(platform?: PlatformOption): void {
    this.editingLinkId = undefined;
    this.selectedPlatform = platform;
    this.linkTitle = '';
    this.linkInput = '';
    this.showLinkModal = true;
  }

  editLink(link: Link): void {
    if (link.id === undefined) {
      void Alert.fire({
        icon: 'warning',
        title: 'Enlace no encontrado o inválido',
        text: 'No se puede editar este enlace porque no tiene un identificador válido.'
      });
      return;
    }

    this.editingLinkId = link.id;
    this.selectedPlatform = getPlatform(link);
    this.linkTitle = link.title;
    this.linkInput = link.url;
    this.showLinkModal = true;
  }

  choosePlatform(platform: PlatformOption): void {
    this.selectedPlatform = platform;
  }

  addLink(): void {
    const platform = this.selectedPlatform;
    if (!platform || this.isSavingLink()) return;

    const url = makePlatformUrl(platform.id, this.linkInput);
    if (!url) {
      void Alert.fire({
        icon: platform.id === 'WHATSAPP' ? 'warning' : 'error',
        title: platform.id === 'WHATSAPP' ? 'Número de teléfono no válido' : 'Enlace no encontrado',
        text: platform.id === 'WHATSAPP'
          ? 'Ingresa un número de teléfono válido.'
          : `Ingresa un ${platform.name} válido. Comprueba el usuario o que la URL use el dominio oficial.`,
        confirmButtonText: 'Corregir',
        confirmButtonColor: '#C87D87'
      });
      return;
    }
    if (!this.linkTitle.trim()) {
      void Alert.fire({ icon: 'warning', title: 'Añade un título', text: 'Escribe el nombre que verán tus visitantes.' });
      return;
    }

    const link: Link = {
      title: this.linkTitle.trim(),
      url,
      platform: platform.id,
      icon: platform.icon,
      isActive: true,
      active: true,
      position: this.links.length
    };

    this.isSavingLink.set(true);
    const existingLink = this.editingLinkId === undefined
      ? undefined
      : this.links.find(item => item.id === this.editingLinkId);
    const payload: Link = this.editingLinkId === undefined
      ? link
      : {
        ...link,
        position: existingLink?.position ?? link.position,
        isActive: existingLink?.isActive ?? true,
        active: existingLink?.active ?? existingLink?.isActive ?? true
      };
    const request = this.editingLinkId === undefined
      ? this.apiService.createLink(this.userId, payload)
      : this.apiService.updateLink(this.editingLinkId, payload);

    request.pipe(
      timeout(6000),
      finalize(() => {
        this.isSavingLink.set(false);
      })
    ).subscribe({
      next: savedLink => {
        if (this.editingLinkId === undefined) {
          this.links = [...this.links, savedLink].sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
          this.closeLinkModal(true);
          return;
        }

        const editedLinkId = this.editingLinkId;
        this.links = this.links.map(existing => existing.id === editedLinkId
          ? { ...existing, ...savedLink, ...payload, id: editedLinkId }
          : existing);
        this.closeLinkModal(true);
        void Alert.fire({
          icon: 'success',
          title: 'Enlace actualizado',
          text: 'Tus cambios ya están publicados.'
        });
      },
      error: (error: unknown) => {
        const action = this.editingLinkId === undefined ? 'crear enlace' : 'editar enlace';
        if (error instanceof HttpErrorResponse) {
          console.error(`Error al ${action}:`, error, { status: error.status, error: error.error });
        } else {
          console.error(`Error al ${action}:`, error);
        }
        this.showLinkSaveError(error);
      }
    });
  }

  deleteLink(id?: number): void {
    if (id === undefined) return;
    this.apiService.deleteLink(id).subscribe({
      next: () => {
        this.links = this.links.filter(link => link.id !== id);
        this.links.forEach((link, index) => link.position = index);
      },
      error: (error: unknown) => {
        console.error('Error al eliminar enlace:', error);
        void Alert.fire({ icon: 'error', title: 'No se pudo eliminar', text: 'Inténtalo nuevamente.' });
      }
    });
  }

  drop(event: CdkDragDrop<Link[]>): void {
    if (event.previousIndex === event.currentIndex) return;

    moveItemInArray(this.links, event.previousIndex, event.currentIndex);
    this.links.forEach((link, index) => link.position = index);
    const linkIds = this.links
      .map(link => link.id)
      .filter((id): id is number => id !== undefined);

    this.isSaving = true;
    this.saveError = false;
    this.saveSuccess = false;
    this.apiService.reorderLinks(linkIds).subscribe({
      next: () => {
        this.isSaving = false;
        this.saveSuccess = true;
        setTimeout(() => this.saveSuccess = false, 2500);
      },
      error: (error: unknown) => {
        console.error('Error al actualizar orden:', error);
        this.isSaving = false;
        this.saveError = true;
        setTimeout(() => this.saveError = false, 3000);
        this.loadLinks();
      }
    });
  }

  getPlatform(link: Link): PlatformOption {
    return getPlatform(link);
  }

  private isValidAvatarUrl(value: string): boolean {
    if (!value) return true;
    if (/^data:image\/(?:png|jpeg|webp|gif|avif);base64,[A-Za-z0-9+/]+=*$/i.test(value)) return true;

    try {
      const url = new URL(value);
      return (url.protocol === 'https:' || url.protocol === 'http:') &&
        url.hostname !== '' &&
        url.username === '' &&
        url.password === '';
    } catch {
      return false;
    }
  }

  private showAvatarLoadError(): void {
    console.error('No se pudo leer o procesar el archivo de imagen.');
    void Alert.fire({
      icon: 'error',
      title: 'No se pudo cargar la imagen',
      text: 'Prueba con otro archivo.'
    });
  }

  closeLinkModal(force = false): void {
    if (this.isSavingLink() && !force) return;
    this.showLinkModal = false;
    this.selectedPlatform = undefined;
    this.editingLinkId = undefined;
  }

  private showLinkSaveError(error: unknown): void {
    const status = error instanceof HttpErrorResponse ? error.status : 0;
    const body = error instanceof HttpErrorResponse ? error.error : undefined;
    let message: string | undefined;

    if (typeof body === 'string') {
      message = body;
    } else if (typeof body === 'object' && body !== null) {
      const response = body as Record<string, unknown>;
      const serverMessage = response['message'] ?? response['error'] ?? response['detail'];
      if (typeof serverMessage === 'string') message = serverMessage;
    }

    if (!message && error instanceof TimeoutError) {
      message = 'El servidor tardó más de 6 segundos en responder. Revisa la conexión e inténtalo nuevamente.';
    } else if (!message && status === 0) {
      message = 'No se pudo conectar con el servidor. Verifica tu conexión e inténtalo nuevamente.';
    } else if (!message && error instanceof Error) {
      message = error.message;
    }

    void Alert.fire({
      icon: 'error',
      title: 'Enlace no encontrado',
      text: message || 'No se pudo guardar el enlace. Revisa los datos e inténtalo nuevamente.',
      confirmButtonText: 'Corregir',
      confirmButtonColor: '#C87D87'
    });
  }

  async copyPublicUrl(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.publicUrl);
      this.copied = true;
      setTimeout(() => this.copied = false, 2200);
    } catch (error) {
      console.error('No se pudo copiar el enlace público:', error);
      void Alert.fire({
        icon: 'error',
        title: 'No se pudo copiar',
        text: 'Tu navegador no permitió copiar el enlace. Puedes seleccionarlo y copiarlo manualmente.'
      });
    }
  }
}
