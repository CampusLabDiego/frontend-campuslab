import {
  Component,
  DestroyRef,
  OnInit,
  inject,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  HttpClient,
  HttpErrorResponse,
  HttpParams
} from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, forkJoin, of } from 'rxjs';

import { PageHeader } from '../../shared/page-header/page-header';
import { API_BASE_URL } from '../../core/auth/msal-config';

interface ReservaFiltro {
  id: number;
  userId: string;
  userEmail: string;
  resourceName: string;
  startDateTime: string;
  purpose: string;
}

interface RecursoFiltro {
  id: number;
  name: string;
}

interface UsuarioFiltro {
  id: string;
  etiqueta: string;
}

@Component({
  selector: 'app-reports',
  imports: [PageHeader, CommonModule, FormsModule],
  templateUrl: './reports.html',
  styleUrl: './reports.css'
})
export class Reports implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);

  usuarios: UsuarioFiltro[] = [];
  recursos: RecursoFiltro[] = [];
  reservas: ReservaFiltro[] = [];

  userId = '';
  resourceId = '';
  bookingId = '';

  cargandoFiltros = signal(false);
  descargando = signal(false);
  errorFiltros = signal('');
  error = signal('');
  mensaje = signal('');

  ngOnInit(): void {
    this.cargarFiltros();
  }

  cargarFiltros(): void {
    this.cargandoFiltros.set(true);
    this.errorFiltros.set('');

    forkJoin({
      reservas: this.http
        .get<ReservaFiltro[]>(`${API_BASE_URL}/api/bookings`)
        .pipe(
          catchError((error: HttpErrorResponse) => {
            this.errorFiltros.set(
              'No se pudieron cargar los usuarios y reservas disponibles.'
            );
            return of([] as ReservaFiltro[]);
          })
        ),

      recursos: this.http
        .get<RecursoFiltro[]>(`${API_BASE_URL}/api/catalog/resources`)
        .pipe(
          catchError((error: HttpErrorResponse) => {
            this.errorFiltros.set(
              'No se pudieron cargar los recursos del catálogo.'
            );
            return of([] as RecursoFiltro[]);
          })
        )
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(({ reservas, recursos }) => {
        this.reservas = reservas ?? [];
        this.recursos = recursos ?? [];

        const usuariosUnicos = new Map<string, string>();

        for (const reserva of this.reservas) {
          const id = reserva.userId?.trim();
          const correo = reserva.userEmail?.trim();

          if (id) {
            usuariosUnicos.set(id, correo || 'Usuario sin correo');
          }
        }

        this.usuarios = Array.from(
          usuariosUnicos,
          ([id, etiqueta]) => ({ id, etiqueta })
        ).sort((a, b) => a.etiqueta.localeCompare(b.etiqueta, 'es'));

        this.recursos.sort((a, b) =>
          a.name.localeCompare(b.name, 'es')
        );

        this.cargandoFiltros.set(false);
      });
  }

  descargarReservas(): void {
    let params = new HttpParams();

    if (this.userId.trim()) {
      params = params.set('userId', this.userId.trim());
    }

    if (this.resourceId.trim()) {
      const id = Number(this.resourceId);

      if (!Number.isSafeInteger(id) || id < 1) {
        this.error.set('El recurso seleccionado no tiene un ID válido.');
        return;
      }

      params = params.set('resourceId', id.toString());
    }

    this.descargar(
      `${API_BASE_URL}/api/bookings/report.xlsx`,
      params,
      'reservas-campuslab.xlsx'
    );
  }

  descargarAuditoria(): void {
    let params = new HttpParams();

    if (this.bookingId.trim()) {
      const id = Number(this.bookingId);

      if (!Number.isSafeInteger(id) || id < 1) {
        this.error.set('La reserva seleccionada no es válida.');
        return;
      }

      params = params.set('bookingId', id.toString());
    }

    this.descargar(
      `${API_BASE_URL}/api/audit/report.xlsx`,
      params,
      'auditoria-campuslab.xlsx'
    );
  }

  private descargar(
    url: string,
    params: HttpParams,
    nombreArchivo: string
  ): void {
    if (this.descargando()) {
      return;
    }

    this.descargando.set(true);
    this.error.set('');
    this.mensaje.set('');

    this.http.get(url, {
      params,
      responseType: 'blob'
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: archivo => {
          const urlArchivo = URL.createObjectURL(archivo);
          const enlace = document.createElement('a');

          enlace.href = urlArchivo;
          enlace.download = nombreArchivo;
          enlace.click();
          enlace.remove();

          setTimeout(() => URL.revokeObjectURL(urlArchivo), 1000);

          this.descargando.set(false);
          this.mensaje.set(`Se descargó ${nombreArchivo}.`);
        },
        error: (error: HttpErrorResponse) => {
          this.descargando.set(false);

          if (error.status === 401 || error.status === 403) {
            this.error.set(
              'Tu cuenta no tiene permiso para descargar este reporte.'
            );
          } else {
            this.error.set(
              'No se pudo generar el Excel. Intenta nuevamente.'
            );
          }
        }
      });
  }
}