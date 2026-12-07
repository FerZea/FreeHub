import { HttpErrorResponse } from '@angular/common/http';
import { FormGroup } from '@angular/forms';

export function apiMessage(error: HttpErrorResponse, fallback: string): string {
  return typeof error.error?.message === 'string' ? error.error.message : fallback;
}

export function formMessage(form: FormGroup, error: HttpErrorResponse, fallback: string): string {
  const message = apiMessage(error, fallback);
  const field = error.error?.field;

  if (typeof field === 'string' && Object.hasOwn(form.controls, field)) {
    const control = form.controls[field];
    control.setErrors({ server: message });
    control.markAsTouched();
    return '';
  }

  return message;
}
