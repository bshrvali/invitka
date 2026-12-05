import { useI18n } from '../../i18n/I18nContext';
import type { InviteState } from '../../lib/constants';
import { ImagePicker } from '../ImagePicker';

type Props = {
  state: InviteState;
  patch: (p: Partial<InviteState>) => void;
  onToast: (msg: string) => void;
};

export function StepConfirm({ state, patch, onToast }: Props) {
  const { t } = useI18n();
  return (
    <section className="wstep">
      <h2>{t('step2Title')}</h2>
      <p className="muted mb">{t('step2Lead')}</p>

      <label className="field">
        <span className="lbl">{t('confirmTitleLabel')}</span>
        <textarea
          className="input"
          maxLength={300}
          value={state.confirmTitle}
          onChange={(e) => patch({ confirmTitle: e.target.value })}
        />
      </label>
      <label className="field">
        <span className="lbl">{t('confirmSubLabel')}</span>
        <input
          className="input"
          maxLength={300}
          value={state.confirmSub}
          onChange={(e) => patch({ confirmSub: e.target.value })}
        />
      </label>
      <label className="field">
        <span className="lbl">{t('confirmBtnLabel')}</span>
        <input
          className="input"
          maxLength={40}
          value={state.confirmBtn}
          onChange={(e) => patch({ confirmBtn: e.target.value })}
        />
      </label>
      <div className="lbl">{t('confirmImage')}</div>
      <ImagePicker value={state.image2} onChange={(image2) => patch({ image2 })} onToast={onToast} />
    </section>
  );
}
