export type FormlyViewerUiLocale = string;

export interface FormlyViewerStepperUiMessages {
  welcomeTitle: string;
  completionSavedTitle: string;
  completionPreviewTitle: string;
  completionScreenoutTitle: string;
  startLabel: string;
  previousLabel: string;
  nextLabel: string;
  submitLabel: string;
  backLabel: string;
  stepCounter: (currentStep: number, totalSteps: number) => string;
  warningCodes: Record<string, string>;
  didNotSaveCodes: Record<string, string>;
  pendingValidationHintMissing: (count: number) => string;
  pendingValidationHintInvalid: (count: number) => string;
}

export interface FormlyViewerUiMessagesDictionary {
  submitLabel: string;
  fields: {
    otherSpecifyLabel: string;
    otherSpecifyPlaceholder: string;
    commentPlaceholder: string;
    customFieldFallbackTitle: string;
  };
  stepper: FormlyViewerStepperUiMessages;
}

export const DEFAULT_FORMLY_VIEWER_UI_DICTIONARIES: Record<FormlyViewerUiLocale, FormlyViewerUiMessagesDictionary> = {
  en: {
    submitLabel: 'Submit',
    fields: {
      otherSpecifyLabel: 'Specify',
      otherSpecifyPlaceholder: 'Specify',
      commentPlaceholder: 'Comment',
      customFieldFallbackTitle: 'Custom field',
    },
    stepper: {
      welcomeTitle: 'Welcome',
      completionSavedTitle: 'Thank you for participating',
      completionPreviewTitle: 'Not saved',
      completionScreenoutTitle: 'Survey completed',
      startLabel: 'Start',
      previousLabel: 'Previous',
      nextLabel: 'Next',
      submitLabel: 'Submit',
      backLabel: 'Back',
      stepCounter: (currentStep, totalSteps) => `Step ${currentStep} of ${totalSteps}`,
      warningCodes: {
        SURVEY_NOT_ACTIVE_PREVIEW: 'This survey is currently not active. Responses cannot be saved.',
      },
      didNotSaveCodes: {
        SURVEY_NOT_ACTIVE_NOT_RECORDED: 'Your responses were not recorded because this survey is not active.',
      },
      pendingValidationHintMissing: (count) => `${count} required answers are still missing in this section.`,
      pendingValidationHintInvalid: (count) => `There are ${count} invalid or incomplete answers in this section.`,
    },
  },
  es: {
    submitLabel: 'Enviar',
    fields: {
      otherSpecifyLabel: 'Especifica',
      otherSpecifyPlaceholder: 'Especifica',
      commentPlaceholder: 'Comentario',
      customFieldFallbackTitle: 'Campo personalizado',
    },
    stepper: {
      welcomeTitle: 'Bienvenida',
      completionSavedTitle: 'Gracias por participar',
      completionPreviewTitle: 'No se guardó',
      completionScreenoutTitle: 'Encuesta finalizada',
      startLabel: 'Comenzar',
      previousLabel: 'Anterior',
      nextLabel: 'Siguiente',
      submitLabel: 'Enviar',
      backLabel: 'Regresar',
      stepCounter: (currentStep, totalSteps) => `Paso ${currentStep} de ${totalSteps}`,
      warningCodes: {
        SURVEY_NOT_ACTIVE_PREVIEW: 'Esta encuesta no está activa. No será posible guardar respuestas.',
      },
      didNotSaveCodes: {
        SURVEY_NOT_ACTIVE_NOT_RECORDED: 'Tus respuestas no fueron registradas porque esta encuesta no está activa.',
      },
      pendingValidationHintMissing: (count) => `Faltan ${count} respuestas obligatorias en esta sección.`,
      pendingValidationHintInvalid: (count) => `Hay ${count} respuestas inválidas o incompletas en esta sección.`,
    },
  },
};

export function normalizeViewerUiLocale(localeCandidate: unknown, fallback: FormlyViewerUiLocale = 'en'): FormlyViewerUiLocale {
  const normalized = `${localeCandidate ?? ''}`.trim().toLowerCase();
  if (!normalized) {
    return fallback;
  }
  if (normalized.startsWith('es')) {
    return 'es';
  }
  if (normalized.startsWith('en')) {
    return 'en';
  }
  return normalized;
}

export function getFormlyViewerUiMessages(localeCandidate?: unknown): FormlyViewerUiMessagesDictionary {
  const locale = normalizeViewerUiLocale(localeCandidate, 'en');
  return DEFAULT_FORMLY_VIEWER_UI_DICTIONARIES[locale] ?? DEFAULT_FORMLY_VIEWER_UI_DICTIONARIES['en'];
}
