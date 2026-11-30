import { useState } from 'react';
import { ApiError } from '../api';
import { useChangePin } from '../api/hooks';
import { useT } from '../store';
import { Field, Icon, tint, useErrorText } from './ui';

/**
 * Lets any logged-in user choose a new PIN. New citizens (and PIN resets) start with the last 4 digits of their
 * mobile number, which others may know, so they should change it.
 */
export function ChangePin() {
  const { t } = useT();
  const change = useChangePin();
  const errorText = useErrorText();
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState('');
  const [pin, setPin] = useState('');
  const [pin2, setPin2] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const digits = (v: string) => v.replace(/\D/g, '').slice(0, 4);
  const reset = () => { setCurrent(''); setPin(''); setPin2(''); setError(''); };

  const submit = () => {
    if (!/^\d{4}$/.test(current) || !/^\d{4}$/.test(pin)) return setError(t('कृपया 4 अंकों का पिन डालें।', 'Please enter a 4-digit PIN.'));
    if (pin !== pin2) return setError(t('दोनों नए पिन एक जैसे नहीं हैं।', 'The two new PINs do not match.'));
    change.mutate({ current, pin }, {
      onSuccess: () => { reset(); setOpen(false); setDone(true); },
      onError: (e) => setError(e instanceof ApiError && e.code === 'invalid_login' ? t('मौजूदा पिन गलत है।', 'The current PIN is wrong.') : errorText(e)),
    });
  };

  if (!open) {
    return (
      <div className="stack" style={{ gap: 6 }}>
        {done ? <div className="ok row" style={{ gap: 6 }}><Icon name="check-circle" />{t('पिन बदल गया।', 'PIN changed.')}</div> : null}
        <button className="btn outline" style={tint('var(--navy)')} onClick={() => { setOpen(true); setDone(false); }}>
          <Icon name="lock-reset" />{t('पिन बदलें', 'Change PIN')}
        </button>
      </div>
    );
  }

  const pinField = { type: 'password', inputMode: 'numeric' as const, maxLength: 4, placeholder: '••••', autoComplete: 'off', style: { letterSpacing: 6 } };
  return (
    <form className="card stack" onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <h3>{t('पिन बदलें', 'Change PIN')}</h3>
      <Field {...pinField} label={t('मौजूदा पिन', 'Current PIN')} required icon="lock-outline" value={current} autoFocus onChange={(e) => { setCurrent(digits(e.target.value)); setError(''); }} />
      <Field {...pinField} label={t('नया पिन', 'New PIN')} required icon="lock-plus-outline" value={pin} onChange={(e) => { setPin(digits(e.target.value)); setError(''); }} />
      <Field {...pinField} label={t('नया पिन दोबारा डालें', 'Confirm new PIN')} required icon="lock-check-outline" value={pin2} onChange={(e) => { setPin2(digits(e.target.value)); setError(''); }} />
      <p className="tiny sub">{t('अन्य डिवाइस पर आप लॉग आउट हो जाएँगे।', 'You will be logged out on other devices.')}</p>
      {error ? <div className="error">{error}</div> : null}
      <div className="row wrap">
        <button type="submit" className="btn" style={tint('var(--green)')} disabled={change.isPending}>
          <Icon name={change.isPending ? 'loading' : 'check'} spin={change.isPending} />{t('पिन सेव करें', 'Save PIN')}
        </button>
        <button type="button" className="btn outline" style={tint('var(--sub)')} onClick={() => { reset(); setOpen(false); }}>{t('रद्द करें', 'Cancel')}</button>
      </div>
    </form>
  );
}
