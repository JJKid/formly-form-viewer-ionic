export type FormlyUiLocale = 'en' | 'es';

type StepperCompletionState = 'completed_saved' | 'completed_preview_not_saved' | 'completed_screenout';

interface FormlyUiParserValidators {
  minAnswers: (minAnswers: number) => string;
  maxAnswers: (maxAnswers: number) => string;
  completeAll: () => string;
  numeric: () => string;
  minValue: (minValue: number) => string;
  maxValue: (maxValue: number) => string;
  integerOnly: () => string;
}

interface FormlyUiValidationMessages {
  required: string;
  minLength: (requiredLength: number) => string;
  maxLength: (requiredLength: number) => string;
  min: (min: number) => string;
  max: (max: number) => string;
  email: string;
  pattern: string;
  minSelections: (minimum: number) => string;
  maxSelections: (maximum: number) => string;
}

interface FormlyUiParserHints {
  singleChoice: string;
  multipleChoice: string;
  multipleChoiceWithComments: string;
  numeric: string;
  date: string;
  matrix: string;
  multipleInput: string;
}

export interface FormlyUiDictionary {
  stepper: {
    welcomeTitle: string;
    startButton: string;
    backButton: string;
    previousButton: string;
    nextButton: string;
    submitButton: string;
    stepCounter: (currentStep: number, totalSteps: number) => string;
    completionTitles: Record<StepperCompletionState, string>;
  };
  fields: {
    otherSpecifyLabel: string;
    otherSpecifyPlaceholder: string;
    commentPlaceholder: string;
    customFieldFallbackTitle: string;
    questionFallbackLabel: (index: number) => string;
    sectionFallbackLabel: (order: number) => string;
  };
  preview: {
    submitButton: string;
    payloadTitle: string;
    payloadDescription: string;
    incompletePayloadDescription: string;
    closeButton: string;
  };
  validation: FormlyUiValidationMessages;
  parser: {
    hints: FormlyUiParserHints;
    otherOptionLabel: string;
    otherPlaceholder: string;
    validators: FormlyUiParserValidators;
  };
}

export const DEFAULT_FORMLY_UI_LOCALE: FormlyUiLocale = 'en';

const DICTIONARY: Record<FormlyUiLocale, FormlyUiDictionary> = {
  en: {
    stepper: {
      welcomeTitle: 'Welcome',
      startButton: 'Start',
      backButton: 'Back',
      previousButton: 'Previous',
      nextButton: 'Next',
      submitButton: 'Submit',
      stepCounter: (currentStep, totalSteps) => `Step ${currentStep} of ${totalSteps}`,
      completionTitles: {
        completed_saved: 'Thanks for participating',
        completed_preview_not_saved: 'Responses were not saved',
        completed_screenout: 'Survey completed',
      },
    },
    fields: {
      otherSpecifyLabel: 'Specify',
      otherSpecifyPlaceholder: 'Specify',
      commentPlaceholder: 'Comment',
      customFieldFallbackTitle: 'Custom field',
      questionFallbackLabel: (index) => `Question ${index}`,
      sectionFallbackLabel: (order) => `Section ${order}`,
    },
    preview: {
      submitButton: 'Submit',
      payloadTitle: 'Response payload preview',
      payloadDescription: 'Simulation only. These answers were not saved or sent to the backend.',
      incompletePayloadDescription: 'The form has incomplete or invalid answers. This partial payload was not saved or sent to the backend.',
      closeButton: 'Close',
    },
    validation: {
      required: 'This field is required',
      minLength: (requiredLength) => `Minimum length is ${requiredLength}`,
      maxLength: (requiredLength) => `Maximum length is ${requiredLength}`,
      min: (min) => `Minimum value is ${min}`,
      max: (max) => `Maximum value is ${max}`,
      email: 'Please enter a valid email address',
      pattern: 'The entered value does not match the required format',
      minSelections: (minimum) => `Select at least ${minimum} answers`,
      maxSelections: (maximum) => `Select no more than ${maximum} answers`,
    },
    parser: {
      hints: {
        singleChoice: 'Choose one of the following options.',
        multipleChoice: 'Select all options you consider necessary.',
        multipleChoiceWithComments: 'Select all options you consider necessary and add comments when needed.',
        numeric: 'Only numbers should be entered in this field.',
        date: 'Select or enter a date.',
        matrix: 'Select one option per row.',
        multipleInput: 'Complete all requested fields.',
      },
      otherOptionLabel: 'Other (specify)',
      otherPlaceholder: 'Specify',
      validators: {
        minAnswers: (minAnswers) => `Please select at least ${minAnswers} answers`,
        maxAnswers: (maxAnswers) => `You can select up to ${maxAnswers} answers`,
        completeAll: () => 'Please complete all fields',
        numeric: () => 'Please enter a valid number',
        minValue: (minValue) => `Please enter a value greater than or equal to ${minValue}`,
        maxValue: (maxValue) => `Please enter a value lower than or equal to ${maxValue}`,
        integerOnly: () => 'Please enter a whole number',
      },
    },
  },
  es: {
    stepper: {
      welcomeTitle: 'Bienvenida',
      startButton: 'Comenzar',
      backButton: 'Regresar',
      previousButton: 'Anterior',
      nextButton: 'Siguiente',
      submitButton: 'Enviar',
      stepCounter: (currentStep, totalSteps) => `Paso ${currentStep} de ${totalSteps}`,
      completionTitles: {
        completed_saved: 'Gracias por participar',
        completed_preview_not_saved: 'No se guardó',
        completed_screenout: 'Encuesta finalizada',
      },
    },
    fields: {
      otherSpecifyLabel: 'Especifica',
      otherSpecifyPlaceholder: 'Especifica',
      commentPlaceholder: 'Comentario',
      customFieldFallbackTitle: 'Campo personalizado',
      questionFallbackLabel: (index) => `Pregunta ${index}`,
      sectionFallbackLabel: (order) => `Sección ${order}`,
    },
    preview: {
      submitButton: 'Enviar',
      payloadTitle: 'Vista previa del payload de respuesta',
      payloadDescription: 'Esto es una simulación. Las respuestas no se guardaron ni se enviaron al backend.',
      incompletePayloadDescription: 'El formulario tiene respuestas incompletas o inválidas. Este payload parcial no se guardó ni se envió al backend.',
      closeButton: 'Cerrar',
    },
    validation: {
      required: 'Este campo es obligatorio',
      minLength: (requiredLength) => `La longitud mínima es ${requiredLength}`,
      maxLength: (requiredLength) => `La longitud máxima es ${requiredLength}`,
      min: (min) => `El valor mínimo es ${min}`,
      max: (max) => `El valor máximo es ${max}`,
      email: 'Ingresa un correo electrónico válido',
      pattern: 'El valor ingresado no cumple el formato requerido',
      minSelections: (minimum) => `Selecciona al menos ${minimum} respuestas`,
      maxSelections: (maximum) => `Selecciona como máximo ${maximum} respuestas`,
    },
    parser: {
      hints: {
        singleChoice: 'Elija una de las siguientes opciones.',
        multipleChoice: 'Selecciona todas las opciones que consideres necesarias.',
        multipleChoiceWithComments: 'Selecciona todas las opciones que consideres necesarias y agrega comentarios cuando aplique.',
        numeric: 'Solo números deben ser ingresados en este campo.',
        date: 'Selecciona o ingresa una fecha.',
        matrix: 'Selecciona una opción por cada fila.',
        multipleInput: 'Completa los campos solicitados.',
      },
      otherOptionLabel: 'Otro (especifica)',
      otherPlaceholder: 'Especifica',
      validators: {
        minAnswers: (minAnswers) => `Selecciona al menos ${minAnswers} respuestas`,
        maxAnswers: (maxAnswers) => `Puedes seleccionar hasta ${maxAnswers} respuestas`,
        completeAll: () => 'Completa todos los campos',
        numeric: () => 'Ingresa un número válido',
        minValue: (minValue) => `Ingresa un valor mayor o igual a ${minValue}`,
        maxValue: (maxValue) => `Ingresa un valor menor o igual a ${maxValue}`,
        integerOnly: () => 'Ingresa un número entero',
      },
    },
  },
};

function normalizeFormlyLocaleCandidate(localeCandidate: unknown): FormlyUiLocale | null {
  const normalized = `${localeCandidate ?? ''}`.trim().toLowerCase();
  if (!normalized) {
    return null;
  }
  if (normalized.startsWith('es')) {
    return 'es';
  }
  return 'en';
}

export function resolveFormlyLocale(...localeCandidates: unknown[]): FormlyUiLocale {
  for (const candidate of localeCandidates) {
    const normalized = normalizeFormlyLocaleCandidate(candidate);
    if (normalized) {
      return normalized;
    }
  }
  return DEFAULT_FORMLY_UI_LOCALE;
}

export function getFormlyUiDictionary(...localeCandidates: unknown[]): FormlyUiDictionary {
  const locale = resolveFormlyLocale(...localeCandidates);
  return DICTIONARY[locale];
}
