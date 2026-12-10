import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import Swal from 'sweetalert2/dist/sweetalert2.esm.all.js';

const CONFIRM_BUTTON_COLOR = '#C87D87';

export function showAuthError(error: unknown, router: Router, loginRequest = false): void {
  if (!(error instanceof HttpErrorResponse)) {
    void Swal.fire({
      icon: 'error',
      title: 'No se pudo completar la solicitud',
      text: 'Ocurrió un error inesperado. Inténtalo nuevamente.',
      confirmButtonColor: CONFIRM_BUTTON_COLOR
    });
    return;
  }

  if (error.status === 0) {
    void Swal.fire({
      icon: 'error',
      title: 'Sin conexión con el servidor',
      text: 'No se pudo conectar con el servidor. Verifica que esté encendido e inténtalo nuevamente.',
      confirmButtonColor: CONFIRM_BUTTON_COLOR
    });
    return;
  }

  if (loginRequest && error.status === 404) {
    void Swal.fire({
      icon: 'warning',
      title: 'Cuenta no encontrada',
      text: 'Esta cuenta no existe. Debes registrarte primero para continuar.',
      confirmButtonText: 'Ir a registrarme',
      showCancelButton: true,
      cancelButtonText: 'Cerrar',
      confirmButtonColor: CONFIRM_BUTTON_COLOR
    }).then(result => {
      if (result.isConfirmed) {
        void router.navigate(['/register']);
      }
    });
    return;
  }

  const message = getServerMessage(error.error);
  void Swal.fire({
    icon: 'error',
    title: 'No se pudo completar la solicitud',
    text: message ?? getFallbackMessage(error.status),
    confirmButtonColor: CONFIRM_BUTTON_COLOR
  });
}

function getServerMessage(body: unknown): string | undefined {
  if (typeof body === 'string' && body.trim()) return body;
  if (typeof body !== 'object' || body === null || !('message' in body)) return undefined;

  const message = body.message;
  return typeof message === 'string' && message.trim() ? message : undefined;
}

function getFallbackMessage(status: number): string {
  if (status === 401) return 'La contraseña es incorrecta.';
  if (status === 409) return 'El usuario o correo ya está registrado.';
  if (status === 400) return 'Los datos enviados no son válidos.';
  return 'Ocurrió un error en el servidor. Inténtalo nuevamente.';
}
