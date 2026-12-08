# formly-form-viewer-ionic

English | [Español](README.es.md)

Ionic controls for answering generated Formly surveys. The host owns design, access permissions and response persistence.

## Register the controls

Use the public module and configuration in the host application's imports:

```ts
import { IonicModule } from '@ionic/angular';
import { FormlyModule } from '@ngx-formly/core';
import {
  FormlyIonicControlsModule,
  withFormlyIonicControls,
} from 'formly-form-viewer-ionic';

// In an NgModule imports array (or importProvidersFrom for a standalone app):
IonicModule.forRoot(),
FormlyModule.forRoot(withFormlyIonicControls()),
FormlyIonicControlsModule,
```

Import the standalone `FormlyViewerComponent` in the component that displays a survey:

```html
<formly-form-viewer
  [fields]="fields"
  [model]="answers"
  [submitting]="saving"
  locale="es"
  (submitForm)="saveAnswers($event)"
/>
```

`fields` is a `FormlyFieldConfig[]`: obtain it from `transformSurveyToFormly(survey).formlyFields` or a generated Formly publication. `answers` holds the person's current answers. The viewer keeps that model when fields or the interface language change.

The host must register the generated control names. Form Builder uses `typeMap: { custom: 'repeat' }` for neutral `custom` containers; a direct parser consumer must supply that mapping or register its own `custom` control.

A survey option `{ code: 'A1', label: 'Option 1' }` becomes a Formly option whose selected value is `'A1'`. The label is what the person reads; the dictionary can translate the stored code later. Empty answers remain empty, not an automatic negative response.

## Supported capture controls

Alongside standard Formly Ionic inputs, the package registers ranking, multiple-input, gender, numbered radio, inline selection, selection with text, repeated fields, step navigation and matrices. Matrix modes are `single`, `multiple`, `text`, `number` and `dual-single`. Matrix response helpers and validators come from `formly-form-parser`; this package does not define another survey or matrix contract.

Generated publications may be serialized as JSON. The viewer restores the parser's selection and matrix validators when loading them, while preserving expressions and answer defaults.

The host must set `saving` before asynchronous persistence and clear it after the result. While `submitting` is true, capture controls and submit actions are blocked. A submit event is not confirmation of storage: the host shows success only after its server or local queue confirms receipt. The viewer does not connect to LimeSurvey, authenticate users or save responses itself.

## Verification

The dependency manifest and lockfile target npm releases. The current checks used the exact local release archives for `survey-structure@2.2.0` and `formly-form-parser@1.2.0`; their archive checksums are recorded in the lockfile. A fresh `npm ci` requires those releases to be available on npm. Publication is paused. Do not substitute older releases or bypass peer dependency checks.

```sh
npm run test:ci
npm run build
```

Karma uses port 9878. Tests render serialized parser output in Chromium, exercise all five matrix modes, ranking, neutral conditions, required/selection validation, localization, model retention and submission blocking. These checks do not replace device testing in an Android host application.
