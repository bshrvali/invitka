import { useI18n } from '../i18n/I18nContext';

type Props = {
  open: boolean;
  onAccept: () => void;
};

export function ConsentGate({ open, onAccept }: Props) {
  const { t } = useI18n();
  if (!open) return null;
  return (
    <div className="consent-gate" id="consentGate">
      <div className="consent-card card">
        <h2>{t('consentTitle')}</h2>
        <p className="muted">{t('consentP1')}</p>
        <p className="muted">{t('consentP2')}</p>
        <button type="button" className="btn block" onClick={onAccept}>
          {t('consentOk')}
        </button>
      </div>
    </div>
  );
}
