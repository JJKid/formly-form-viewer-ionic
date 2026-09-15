# formly-form-viewer-ionic

[English](README.md) | Español

Controles Ionic para contestar encuestas Formly generadas. La aplicación huésped administra el diseño, los permisos de acceso y la persistencia de respuestas.

## Registrar los controles

Use el módulo y la configuración públicos en los imports de la aplicación:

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

Importe el componente standalone `FormlyViewerComponent` donde se muestra la encuesta:

```html
<formly-form-viewer
  [fields]="fields"
  [model]="answers"
  [submitting]="saving"
  locale="es"
  (submitForm)="saveAnswers($event)"
/>
```

`fields` es un `FormlyFieldConfig[]`: se obtiene de `transformSurveyToFormly(survey).formlyFields` o de una publicación Formly generada. `answers` contiene las respuestas actuales. El visor conserva ese modelo al cambiar los campos o el idioma de la interfaz.

La aplicación debe registrar los nombres de los controles generados. Form Builder usa `typeMap: { custom: 'repeat' }` para sus contenedores neutrales `custom`; un consumidor directo del parser debe proporcionar ese mapeo o registrar su propio control `custom`.

Una opción de encuesta `{ code: 'A1', label: 'Option 1' }` se convierte en una opción Formly cuyo valor seleccionado es `'A1'`. La etiqueta es lo que lee la persona; el diccionario puede traducir el código guardado después. Las respuestas vacías permanecen vacías, no se vuelven negativas automáticamente.

## Controles de captura soportados

Además de los inputs estándar de Formly Ionic, el paquete registra ranking, entrada múltiple, género, radio numerado, selección en línea, selección con texto, campos agrupados, navegación por pasos y matrices. Los modos de matriz son `single`, `multiple`, `text`, `number` y `dual-single`. Los helpers y validadores de respuesta de matriz pertenecen a `formly-form-parser`; este paquete no define otro contrato de encuesta o matriz.

Las publicaciones generadas pueden serializarse como JSON. Al cargarlas, el visor restaura los validadores de selección y matriz del parser y conserva las expresiones y los valores predeterminados.

La aplicación debe activar `saving` antes de persistir de forma asíncrona y desactivarlo al recibir el resultado. Mientras `submitting` sea verdadero, se bloquean los controles y las acciones de envío. El evento de envío no confirma almacenamiento: la aplicación muestra éxito sólo cuando el servidor o la cola local confirma recepción. El visor no se conecta a LimeSurvey, autentica usuarios ni guarda respuestas por sí mismo.

## Verificación

El manifiesto y el lockfile apuntan a versiones npm. Las comprobaciones actuales usaron los archivos de publicación locales exactos de `survey-structure@3.0.0` y `formly-form-parser@2.0.0`; sus checksums están registrados en el lockfile. Una instalación limpia con `npm ci` requiere que esas versiones estén disponibles en npm. La publicación está pausada. No sustituya versiones anteriores ni omita la comprobación de peer dependencies.

```sh
npm run test:ci
npm run build
```

Karma usa el puerto 9878. Las pruebas renderizan en Chromium la salida serializada del parser y comprueban las cinco matrices, ranking, condiciones neutrales, obligatoriedad, validación de selección, idioma, conservación del modelo y bloqueo durante el envío. No sustituyen las pruebas en un dispositivo Android con una aplicación huésped.
