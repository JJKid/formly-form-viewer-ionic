import { isFormlyTimerNavigationBlocked, registerFormlyTimerAdvance } from 'formly-form-parser';
import { Component, DoCheck, ElementRef, OnDestroy } from '@angular/core';
import { FieldType, FieldTypeConfig, FormlyFieldConfig, FormlyFieldProps } from '@ngx-formly/core';
import { getFormlyUiDictionary } from '../../i18n/formly-ui.i18n';
import { collectInvalidLeafIssues, hasVisibleContent, isStepValid, markCurrentStepTouched } from './step-validation';

type CompletionState = 'completed_saved' | 'completed_preview_not_saved' | 'completed_screenout' | null;

interface StepperResponseState {
  active?: boolean;
  canSaveResponses?: boolean;
  submitMode?: 'submit' | 'submit_preview' | string;
  language?: string;
  endText?: string;
  warningCodes?: string[];
  didNotSaveCode?: string | null;
}

interface StepperProps extends FormlyFieldProps {
  locale?: string;
  showProgress?: boolean;
  allowPrevious?: boolean;
  showGroupInfo?: boolean;
  showGroupName?: boolean;
  showGroupDescription?: boolean;
  showWelcome?: boolean;
  surveyTitle?: string;
  surveyDescription?: string;
  welcomeText?: string;
  endText?: string;
  policyNotice?: string;
  questionIndex?: number;
  navigationDelay?: number;
  surveyActive?: boolean;
  welcomeTitle?: string;
  startLabel?: string;
  previousLabel?: string;
  nextLabel?: string;
  submitLabel?: string;
  completionBackLabel?: string;
  responseState?: StepperResponseState | null;
}

@Component({
  standalone: false,
  selector: 'formly-field-stepper',
  templateUrl: './formly-field-stepper.component.html',
  styleUrls: ['./formly-field-stepper.component.scss'],
})
export class FormlyFieldStepperComponent extends FieldType<FieldTypeConfig<StepperProps>> implements DoCheck, OnDestroy {
  private timerAdvanceField?: FormlyFieldConfig;
  private unregisterTimerAdvance?: () => void;
  private navigationTimer?: ReturnType<typeof setTimeout>;
  readonly isStepValid = isStepValid;
  readonly markCurrentStepTouched = markCurrentStepTouched;
  currentStepIndex = 0;
  hasStarted = false;
  completionState: CompletionState = null;
  private visibleStepIndexesSnapshot: number[] = [];
  private activeStepIndexSnapshot = -1;

  constructor(private readonly hostElementRef: ElementRef<HTMLElement>) {
    super();
  }

  get steps(): FormlyFieldConfig[] {
    return Array.isArray(this.field.fieldGroup) ? this.field.fieldGroup : [];
  }

  get hasSteps(): boolean {
    return this.visibleStepIndexes.length > 0;
  }

  get currentStep(): FormlyFieldConfig | null {
    const activeIndex = this.activeStepIndex;
    if (activeIndex < 0) {
      return null;
    }
    return this.steps[activeIndex] ?? null;
  }

  get canGoPrevious(): boolean {
    if (!this.allowPrevious || isFormlyTimerNavigationBlocked(this.currentStep, 'previous', true)) {
      return false;
    }
    const activeIndex = this.activeStepIndex;
    if (activeIndex < 0) {
      return false;
    }
    const position = this.visibleStepIndexes.indexOf(activeIndex);
    return position > 0;
  }

  get timerBlocksNext(): boolean {
    return isFormlyTimerNavigationBlocked(this.currentStep, 'next', true);
  }

  get canGoNext(): boolean {
    const activeIndex = this.activeStepIndex;
    if (activeIndex < 0) {
      return false;
    }
    const position = this.visibleStepIndexes.indexOf(activeIndex);
    return position >= 0 && position < this.visibleStepIndexes.length - 1;
  }

  get isLastStep(): boolean {
    const activeIndex = this.activeStepIndex;
    if (activeIndex < 0) {
      return true;
    }
    const position = this.visibleStepIndexes.indexOf(activeIndex);
    return position === this.visibleStepIndexes.length - 1;
  }

  get currentStepNumber(): number {
    const activeIndex = this.activeStepIndex;
    if (activeIndex < 0) {
      return 0;
    }
    return this.visibleStepIndexes.indexOf(activeIndex) + 1;
  }

  get totalStepCount(): number {
    return this.visibleStepIndexes.length;
  }

  get progressValue(): number {
    if (!this.totalStepCount) {
      return 0;
    }
    return this.currentStepNumber / this.totalStepCount;
  }

  get allowPrevious(): boolean {
    return this.props.allowPrevious !== false;
  }

  get showWelcomeScreen(): boolean {
    return !!this.props.showWelcome && !this.hasStarted;
  }

  get showCompletionScreen(): boolean {
    return this.completionState !== null;
  }

  get completionTitle(): string {
    if (!this.completionState) {
      return this.dictionary.stepper.completionTitles.completed_saved;
    }
    return this.dictionary.stepper.completionTitles[this.completionState];
  }

  get completionEndText(): string {
    const responseState = this.props.responseState;
    const contextEndText = `${responseState?.endText ?? ''}`.trim();
    if (contextEndText) {
      return contextEndText;
    }
    return `${this.props.endText ?? ''}`.trim();
  }

  get completionWarningCodes(): string[] {
    return Array.isArray(this.props.responseState?.warningCodes)
      ? this.props.responseState?.warningCodes ?? []
      : [];
  }

  get didNotSaveCode(): string | null {
    return this.props.responseState?.didNotSaveCode ?? null;
  }

  get welcomeTitle(): string {
    return `${this.props.welcomeTitle ?? this.dictionary.stepper.welcomeTitle}`;
  }

  get startButtonLabel(): string {
    return `${this.props.startLabel ?? this.dictionary.stepper.startButton}`;
  }

  get previousButtonLabel(): string {
    return `${this.props.previousLabel ?? this.dictionary.stepper.previousButton}`;
  }

  get nextButtonLabel(): string {
    return `${this.props.nextLabel ?? this.dictionary.stepper.nextButton}`;
  }

  get submitButtonLabel(): string {
    return `${this.props.submitLabel ?? this.dictionary.stepper.submitButton}`;
  }

  get completionBackButtonLabel(): string {
    return `${this.props.completionBackLabel ?? this.dictionary.stepper.backButton}`;
  }

  get pendingRequiredFieldLabels(): string[] {
    const issues = collectInvalidLeafIssues(this.currentStep, this.props.locale, this.props.responseState?.language);
    const labels = issues.map((issue) => issue.message ? `${issue.label}: ${issue.message}` : issue.label);
    return Array.from(new Set(labels));
  }

  get pendingRequiredHint(): string {
    const issues = collectInvalidLeafIssues(this.currentStep, this.props.locale, this.props.responseState?.language);
    const count = issues.length;
    if (!count) {
      return '';
    }
    const onlyMissing = issues.every((issue) => issue.type === 'missing');
    return this.isSpanishLocale
      ? (onlyMissing
        ? `Faltan ${count} respuestas obligatorias en esta sección.`
        : `Hay ${count} respuestas inválidas o incompletas en esta sección.`)
      : (onlyMissing
        ? `${count} required answers are still missing in this section.`
        : `There are ${count} invalid or incomplete answers in this section.`);
  }

  get stepCounterLabel(): string {
    return this.dictionary.stepper.stepCounter(this.currentStepNumber, this.totalStepCount);
  }

  private get dictionary() {
    return getFormlyUiDictionary(
      this.props.locale,
      this.props.responseState?.language,
    );
  }

  private get canSaveResponses(): boolean {
    const responseState = this.props.responseState;
    if (typeof responseState?.canSaveResponses === 'boolean') {
      return responseState.canSaveResponses;
    }
    if (typeof this.props.surveyActive === 'boolean') {
      return this.props.surveyActive;
    }
    return true;
  }

  private get isSpanishLocale(): boolean {
    return `${this.props.locale ?? this.props.responseState?.language ?? ''}`.trim().toLowerCase().startsWith('es');
  }

  ngOnDestroy(): void {
    this.cancelPendingNavigation();
    this.unregisterTimerAdvance?.();
  }

  private cancelPendingNavigation(): void {
    if (this.navigationTimer) clearTimeout(this.navigationTimer);
    this.navigationTimer = undefined;
  }

  ngDoCheck(): void {
    this.refreshStepStateSnapshots();
    if (this.field !== this.timerAdvanceField) {
      this.unregisterTimerAdvance?.();
      this.timerAdvanceField = this.field;
      this.unregisterTimerAdvance = registerFormlyTimerAdvance(this.field, () => this.advanceOnExpiry());
    }
  }

  private advanceOnExpiry(): void {
    this.cancelPendingNavigation();
    this.refreshStepStateSnapshots();
    const step = this.currentStep;
    this.markCurrentStepTouched(step);
    if (!this.isStepValid(step) || this.timerBlocksNext) return;
    if (this.isLastStep) this.submitFromStepper();
    else this.goNextIfAvailable();
  }

  startSurvey(): void {
    this.hasStarted = true;
    this.completionState = null;
    this.currentStepIndex = this.activeStepIndex >= 0 ? this.activeStepIndex : 0;
    if (!this.hasSteps) {
      this.completionState = 'completed_screenout';
    }
    this.scrollToTop();
  }

  previousStep(): void {
    this.cancelPendingNavigation();
    if (!this.canGoPrevious) {
      return;
    }
    const activeIndex = this.activeStepIndex;
    const visibleIndexes = this.visibleStepIndexes;
    const position = visibleIndexes.indexOf(activeIndex);
    this.currentStepIndex = visibleIndexes[Math.max(0, position - 1)] ?? this.currentStepIndex;
    this.scrollToTop();
  }

  nextStep(): void {
    if (this.navigationTimer || this.timerBlocksNext) return;
    const delayMs = Math.max(0, Number(this.props.navigationDelay ?? 0)) * 1000;
    if (delayMs > 0) {
      this.navigationTimer = setTimeout(() => {
        this.navigationTimer = undefined;
        this.goNextIfAvailable();
      }, delayMs);
      return;
    }
    this.goNextIfAvailable();
  }

  submitFromStepper(event?: Event): void {
    if (this.timerBlocksNext) return;
    const trigger = (event?.target as HTMLElement | undefined) ?? this.hostElementRef.nativeElement;
    this.markCurrentStepTouched(this.currentStep);
    if (!this.form.valid) {
      return;
    }

    if (this.canSaveResponses) {
      const hostForm = trigger?.closest('form') as HTMLFormElement | null;
      hostForm?.requestSubmit();
      // The host confirms persistence; dispatch alone does not mean the answers were saved.
      return;
    }

    this.completionState = 'completed_preview_not_saved';
  }

  goBackToSurvey(): void {
    this.completionState = null;
    this.scrollToTop();
  }

  trackByStep = (index: number): number => index;

  private goNextIfAvailable(): void {
    if (!this.canGoNext || this.timerBlocksNext || !this.isStepValid(this.currentStep)) {
      return;
    }
    const activeIndex = this.activeStepIndex;
    const visibleIndexes = this.visibleStepIndexes;
    const position = visibleIndexes.indexOf(activeIndex);
    this.currentStepIndex = visibleIndexes[position + 1] ?? this.currentStepIndex;
    this.scrollToTop();
  }

  /**
   * Visible steps are those that still contain at least one visible question.
   * This prevents empty pages when visibility conditions hide all their questions.
   */
  private get visibleStepIndexes(): number[] {
    return this.visibleStepIndexesSnapshot;
  }

  /**
   * Keep current index aligned with the closest visible step.
   */
  private get activeStepIndex(): number {
    return this.activeStepIndexSnapshot;
  }

  private refreshStepStateSnapshots(): void {
    const visibleIndexes: number[] = [];
    this.steps.forEach((step, index) => {
      if (hasVisibleContent(step)) {
        visibleIndexes.push(index);
      }
    });

    this.visibleStepIndexesSnapshot = visibleIndexes;

    if (!visibleIndexes.length) {
      this.activeStepIndexSnapshot = -1;
      return;
    }

    if (visibleIndexes.includes(this.currentStepIndex)) {
      this.activeStepIndexSnapshot = this.currentStepIndex;
      return;
    }

    const nextVisible = visibleIndexes.find((index) => index > this.currentStepIndex);
    this.activeStepIndexSnapshot = nextVisible ?? visibleIndexes[visibleIndexes.length - 1];
    this.currentStepIndex = this.activeStepIndexSnapshot;
  }

  private scrollToTop(): void {
    const host = this.hostElementRef?.nativeElement;
    if (!host) {
      return;
    }

    const ionContent = host.closest('ion-content') as (HTMLElement & { scrollToTop?: (duration?: number) => Promise<void> }) | null;
    if (ionContent?.scrollToTop) {
      ionContent.scrollToTop(220).catch(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
      return;
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
