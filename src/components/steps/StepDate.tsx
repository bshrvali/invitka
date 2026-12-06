import { useI18n } from '../../i18n/I18nContext';
import { DATE_OPTIONS_MAX, type DateMode, type InviteState } from '../../lib/constants';
import { todayISODate } from '../../lib/media';
import { ImagePicker } from '../ImagePicker';

type Props = {
  state: InviteState;
  patch: (p: Partial<InviteState>) => void;
  onToast: (msg: string) => void;
};

export function StepDate({ state, patch, onToast }: Props) {
  const { t } = useI18n();
  const minDate = todayISODate();

  const setMode = (dateMode: DateMode) => {
    const next: Partial<InviteState> = { dateMode };
    if (dateMode === 'suggested' && !state.dateOptions.length) next.dateOptions = [''];
    patch(next);
  };

  const updateOption = (index: number, part: 'date' | 'time', value: string) => {
    const next = [...state.dateOptions];
    const [d = '', tm = ''] = (next[index] || '').split('T');
    next[index] = part === 'date' ? `${value}T${tm}` : `${d}T${value}`;
    patch({ dateOptions: next });
  };

  return (
    <section className="wstep">
      <h2>{t('step3Title')}</h2>
      <p className="muted mb">{t('step3Lead')}</p>

      <div className="date-mode" role="radiogroup">
        <label className="date-mode-card">
          <input
            type="radio"
            name="dateMode"
            value="recipient"
            checked={state.dateMode === 'recipient'}
            onChange={() => setMode('recipient')}
          />
          <span className="date-mode-icon" aria-hidden="true">
            ♡
          </span>
          <span className="date-mode-copy">
            <strong>{t('dateModeRecipient')}</strong>
            <span>{t('dateModeRecipientHint')}</span>
          </span>
          <span className="date-mode-check" aria-hidden="true" />
        </label>
        <label className="date-mode-card">
          <input
            type="radio"
            name="dateMode"
            value="suggested"
            checked={state.dateMode === 'suggested'}
            onChange={() => setMode('suggested')}
          />
          <span className="date-mode-icon" aria-hidden="true">
            📅
          </span>
          <span className="date-mode-copy">
            <strong>{t('dateModeSuggested')}</strong>
            <span>{t('dateModeSuggestedHint')}</span>
          </span>
          <span className="date-mode-check" aria-hidden="true" />
        </label>
      </div>

      {state.dateMode === 'suggested' && (
        <div id="dateOptionsEditor">
          <div className="date-options-heading">
            <span className="lbl">{t('whenMeet')}</span>
            <span className="date-options-count">
              {t('ofMax', { n: state.dateOptions.length, max: DATE_OPTIONS_MAX })}
            </span>
          </div>
          <div className="date-options-editor">
            {state.dateOptions.map((iso, index) => {
              const [date = '', time = ''] = iso.split('T');
              return (
                <div className="date-option-row" key={index}>
                  <div className="date-option-heading">
                    <span className="date-option-number">{index + 1}</span>
                    <strong>{t('meetOption')}</strong>
                    <button
                      className="date-option-remove"
                      type="button"
                      aria-label={t('removeOption', { n: index + 1 })}
                      onClick={() =>
                        patch({ dateOptions: state.dateOptions.filter((_, i) => i !== index) })
                      }
                    >
                      ✕
                    </button>
                  </div>
                  <div className="date-option-fields">
                    <div className="field date-option-field">
                      <label className="lbl" htmlFor={`dateOption-${index}`}>
                        {t('date')}
                      </label>
                      <input
                        className="input"
                        id={`dateOption-${index}`}
                        type="date"
                        min={minDate}
                        value={date}
                        onChange={(e) => updateOption(index, 'date', e.target.value)}
                      />
                    </div>
                    <div className="field date-option-field">
                      <label className="lbl" htmlFor={`timeOption-${index}`}>
                        {t('time')}
                      </label>
                      <input
                        className="input"
                        id={`timeOption-${index}`}
                        type="time"
                        value={time}
                        onChange={(e) => updateOption(index, 'time', e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <button
            className="date-option-add"
            type="button"
            disabled={state.dateOptions.length >= DATE_OPTIONS_MAX}
            onClick={() => {
              if (state.dateOptions.length >= DATE_OPTIONS_MAX) return;
              patch({ dateOptions: [...state.dateOptions, ''] });
            }}
          >
            {t('addOption')}
          </button>
          <p className="date-options-hint">
            <span aria-hidden="true">♡</span> {t('dateOptionsHint')}
          </p>
        </div>
      )}

      <label className="field">
        <span className="lbl">{t('screenTitle')}</span>
        <textarea
          className="input"
          maxLength={200}
          value={state.dateTitle}
          onChange={(e) => patch({ dateTitle: e.target.value })}
        />
      </label>
      <label className="field">
        <span className="lbl">{t('buttonText')}</span>
        <input
          className="input"
          maxLength={40}
          value={state.dateBtn}
          onChange={(e) => patch({ dateBtn: e.target.value })}
        />
      </label>
      <div className="lbl">{t('screenImage')}</div>
      <ImagePicker value={state.imageDate} onChange={(imageDate) => patch({ imageDate })} onToast={onToast} />
    </section>
  );
}
