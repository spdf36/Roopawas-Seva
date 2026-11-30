import { useState } from 'react';
import { ApiError } from '../api';
import { useChangePin } from '../api/hooks';
import { useT } from '../store';
import { C } from '../theme';
import { Btn, Card, ErrorText, Field, OkText, Txt, useErrorText } from './ui';

/**
 * Lets any logged-in user choose a new PIN (the website's web/src/components/ChangePin.tsx). New citizens and PIN
 * resets start with the last 4 digits of the mobile number, which others may know, so they should change it.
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
  const [done, setDone] = useState('');

  const digits = (v: string) => v.replace(/\D/g, '').slice(0, 4);
  const reset = () => { setCurrent(''); setPin(''); setPin2(''); setError(''); };

  const submit = () => {
    if (!/^\d{4}$/.test(current) || !/^\d{4}$/.test(pin)) return setError(t('कृपया 4 अंकों का पिन डालें।', 'Please enter a 4-digit PIN.'));
    if (pin !== pin2) return setError(t('दोनों नए पिन एक जैसे नहीं हैं।', 'The two new PINs do not match.'));
    change.mutate({ current, pin }, {
      onSuccess: () => { reset(); setOpen(false); setDone(t('पिन बदल गया।', 'PIN changed.')); },
      onError: (e) => setError(e instanceof ApiError && e.code === 'invalid_login' ? t('मौजूदा पिन गलत है।', 'The current PIN is wrong.') : errorText(e)),
    });
  };

  if (!open) {
    return (
      <>
        <OkText text={done} />
        <Btn outline color={C.navy} icon="lock-reset" label={t('पिन बदलें', 'Change PIN')} onPress={() => { setOpen(true); setDone(''); }} />
      </>
    );
  }

  const pinProps = { keyboardType: 'number-pad' as const, secureTextEntry: true, maxLength: 4, placeholder: '••••' };
  return (
    <Card style={{ gap: 12 }}>
      <Txt w="b" size={16} color={C.navy}>{t('पिन बदलें', 'Change PIN')}</Txt>
      <Field {...pinProps} label={t('मौजूदा पिन', 'Current PIN')} required icon="lock-outline" value={current} autoFocus onChangeText={(v) => { setCurrent(digits(v)); setError(''); }} />
      <Field {...pinProps} label={t('नया पिन', 'New PIN')} required icon="lock-plus-outline" value={pin} onChangeText={(v) => { setPin(digits(v)); setError(''); }} />
      <Field {...pinProps} label={t('नया पिन दोबारा डालें', 'Confirm new PIN')} required icon="lock-check-outline" value={pin2} onChangeText={(v) => { setPin2(digits(v)); setError(''); }} />
      <Txt size={12} color={C.sub}>{t('अन्य डिवाइस पर आप लॉग आउट हो जाएँगे।', 'You will be logged out on other devices.')}</Txt>
      <ErrorText text={error} />
      <Btn label={t('पिन सेव करें', 'Save PIN')} icon="check" color={C.green} busy={change.isPending} onPress={submit} />
      <Btn outline color={C.sub} label={t('रद्द करें', 'Cancel')} onPress={() => { reset(); setOpen(false); }} />
    </Card>
  );
}
